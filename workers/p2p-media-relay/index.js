const MAX_BYTES = 100 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function response(body, status, origin, extra = {}) {
  return new Response(body, { status, headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET,POST,DELETE,OPTIONS",
    "access-control-allow-headers": "authorization,content-type,x-conversation-id,x-recipient-id,x-expires-at",
    "vary": "Origin",
    ...extra
  }});
}
function json(data, status, origin, extra) {
  return response(JSON.stringify(data), status, origin, extra);
}
function allowedOrigin(request, env) {
  const origin = request.headers.get("origin") || "";
  return origin && origin === env.ALLOWED_ORIGIN ? origin : null;
}
async function authenticatedUser(request, env) {
  const authorization = request.headers.get("authorization") || "";
  if (!/^Bearer\s+\S+$/i.test(authorization)) return null;
  const result = await fetch(env.SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/user", {
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, authorization }
  });
  if (!result.ok) return null;
  const user = await result.json();
  return user && UUID.test(user.id || "") ? { id: user.id, authorization } : null;
}
async function authorizedConversation(user, conversationId, recipientId, env) {
  const result = await fetch(env.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/rpc/authorize_p2p_media_relay", {
    method: "POST",
    headers: {
      apikey: env.SUPABASE_PUBLISHABLE_KEY,
      authorization: user.authorization,
      "content-type": "application/json"
    },
    body: JSON.stringify({ p_conversation_id: conversationId, p_recipient_id: recipientId })
  });
  if (!result.ok) return false;
  return result.json().then(Boolean).catch(() => false);
}
function objectKey(id) { return "media/" + id; }

export default {
  async fetch(request, env) {
    const origin = allowedOrigin(request, env);
    if (!origin) return new Response("Origin not allowed", { status: 403 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: {
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET,POST,DELETE,OPTIONS",
      "access-control-allow-headers": "authorization,content-type,x-conversation-id,x-recipient-id,x-expires-at",
      "access-control-max-age": "600",
      "vary": "Origin"
    }});
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/v1\/transfers\/([0-9a-f-]{36})$/i);
    if (!["POST","GET","DELETE"].includes(request.method)) return json({ error: "Method not allowed" }, 405, origin);
    const user = await authenticatedUser(request, env);
    if (!user) return json({ error: "Authentication required" }, 401, origin);

    if (request.method === "POST" && url.pathname === "/v1/transfers") {
      const conversationId = request.headers.get("x-conversation-id") || "";
      const recipientId = request.headers.get("x-recipient-id") || "";
      const expiresAt = Date.parse(request.headers.get("x-expires-at") || "");
      const lengthHeader = request.headers.get("content-length");
      const length = lengthHeader === null ? null : Number(lengthHeader);
      if (!UUID.test(conversationId) || !UUID.test(recipientId) || recipientId === user.id ||
          !Number.isFinite(expiresAt) || expiresAt <= Date.now() || expiresAt > Date.now() + 24*60*60*1000 ||
          (length !== null && (!Number.isSafeInteger(length) || length < 17 || length > MAX_BYTES + 16)) ||
          !request.body) {
        return json({ error: "Invalid transfer metadata or file size" }, 400, origin);
      }
      if (!await authorizedConversation(user, conversationId, recipientId, env)) {
        return json({ error: "Conversation access denied" }, 403, origin);
      }
      const id = crypto.randomUUID();
      let actualBytes = 0;
      const boundedBody = request.body.pipeThrough(new TransformStream({
        transform(chunk, controller) {
          actualBytes += chunk.byteLength;
          if (actualBytes > MAX_BYTES + 16) throw new Error("Encrypted media exceeds the 100 MB limit.");
          controller.enqueue(chunk);
        },
        flush() {
          if (actualBytes < 17) throw new Error("Encrypted media payload is incomplete.");
        }
      }));
      try {
        await env.MEDIA_BUCKET.put(objectKey(id), boundedBody, {
          httpMetadata: { contentType: "application/octet-stream", cacheControl: "no-store" },
          customMetadata: {
            senderId: user.id, recipientId, conversationId,
            expiresAt: new Date(expiresAt).toISOString(), encrypted: "true"
          }
        });
      } catch (error) {
        return json({ error: error?.message || "Encrypted upload failed" }, 413, origin);
      }
      return json({ transferId: id, expiresAt: new Date(expiresAt).toISOString() }, 201, origin);
    }

    if (!match) return json({ error: "Not found" }, 404, origin);
    const id = match[1];
    const object = await env.MEDIA_BUCKET.get(objectKey(id));
    if (!object) return json({ error: "Transfer not found or expired" }, 404, origin);
    const meta = object.customMetadata || {};
    if (Date.parse(meta.expiresAt || "") <= Date.now()) {
      await env.MEDIA_BUCKET.delete(objectKey(id));
      return json({ error: "Transfer expired" }, 410, origin);
    }
    if (request.method === "GET") {
      if (user.id !== meta.recipientId) return json({ error: "Recipient only" }, 403, origin);
      // Re-check current conversation membership at download time. A recipient
      // removed from a group (or blocked in a direct conversation) must not be
      // able to use an old R2 transfer URL/token to fetch the ciphertext later.
      if (!UUID.test(meta.conversationId || "") || !UUID.test(meta.senderId || "") ||
          !await authorizedConversation(user, meta.conversationId, meta.senderId, env)) {
        return json({ error: "Conversation access denied" }, 403, origin);
      }
      return new Response(object.body, { status: 200, headers: {
        "content-type": "application/octet-stream",
        "content-length": String(object.size),
        "cache-control": "no-store",
        "x-nextgen-encrypted": "1",
        "access-control-allow-origin": origin,
        "vary": "Origin"
      }});
    }
    if (user.id !== meta.senderId && user.id !== meta.recipientId) return json({ error: "Not a transfer participant" }, 403, origin);
    await env.MEDIA_BUCKET.delete(objectKey(id));
    return json({ deleted: true }, 200, origin);
  },

  async scheduled(controller, env) {
    const now = Date.now();
    let cursor;
    let scanned = 0;
    do {
      const page = await env.MEDIA_BUCKET.list({ prefix: "media/", cursor, limit: 500, include: ["customMetadata"] });
      const expired = page.objects.filter((item) =>
        Date.parse(item.customMetadata?.expiresAt || "9999-12-31T00:00:00.000Z") <= now
      ).map((item) => item.key);
      if (expired.length) await env.MEDIA_BUCKET.delete(expired);
      scanned += page.objects.length;
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor && scanned < 2000);
  }
};
