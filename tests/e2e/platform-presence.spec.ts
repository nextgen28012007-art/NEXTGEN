import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

const sdkMock = `
export function createClient(){
  return {
    auth:{getSession:async()=>({data:{session:{user:{id:"test-user"}}},error:null})},
    functions:{invoke:async(name,{body})=>{
      window.__presenceHeartbeat={name,body};
      return {data:{ok:true},error:null};
    }}
  };
}`;

async function mockSdk(page:any) {
  await page.route("**/npm/@supabase/supabase-js@2/+esm",route=>route.fulfill({
    status:200,headers:{"Access-Control-Allow-Origin":"*"},contentType:"application/javascript",body:sdkMock
  }));
}

test.describe("NEXTGEN platform presence",()=>{
  test("signed-in browser sends a website heartbeat",async({page})=>{
    await mockSdk(page);
    await page.goto("/tests/fixtures/platform-presence.html");
    await expect.poll(()=>page.evaluate(()=>window.__presenceHeartbeat?.body?.platform)).toBe("web");
    expect(await page.evaluate(()=>window.__presenceHeartbeat.name)).toBe("nextgen-presence");
    expect(await page.evaluate(()=>window.__presenceHeartbeat.body.action)).toBe("heartbeat");
  });

  test("native Android WebView is counted separately from the website",async({page})=>{
    await page.addInitScript(()=>{window.NEXTGEN_NATIVE_APP=true;});
    await mockSdk(page);
    await page.goto("/tests/fixtures/platform-presence.html");
    await expect.poll(()=>page.evaluate(()=>window.__presenceHeartbeat?.body?.platform)).toBe("android");
  });

  test("NEXTGEN Owner APK user-agent marker is counted as Android",async({page})=>{
    await page.addInitScript(()=>{
      Object.defineProperty(navigator,"userAgent",{get:()=>"Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36 NEXTGENOwnerAndroid/1.0"});
    });
    await mockSdk(page);
    await page.goto("/tests/fixtures/platform-presence.html");
    await expect.poll(()=>page.evaluate(()=>window.__presenceHeartbeat?.body?.platform)).toBe("android");
  });

  test("Owner dashboard displays distinct live website and Android counts",async({page})=>{
    await page.route("**/npm/@supabase/supabase-js@2/+esm",route=>route.fulfill({
      status:200,headers:{"Access-Control-Allow-Origin":"*"},contentType:"application/javascript",body:`
        export function createClient(){
          return {
            auth:{getSession:async()=>({data:{session:{user:{id:"chairman"}}},error:null}),signOut:async()=>({}),onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},
            rpc:async()=>({data:{},error:null}),
            functions:{invoke:async(name)=>name==="nextgen-presence"?{data:{
              website_active_users:8,android_app_active_users:5,total_active_users:12,
              active_window_seconds:90,sampled_at:"2027-01-01T12:00:00.000Z"
            },error:null}:{data:{runs:[]},error:null}},
            from:()=>({select:()=>({order:()=>({order:()=>({then:resolve=>resolve({data:[],error:null})})})})})
          };
        }`
    }));
    await page.goto("/admin/index.html");
    await expect(page.locator("#presenceWeb")).toHaveText("8");
    await expect(page.locator("#presenceAndroid")).toHaveText("5");
    await expect(page.locator("#presenceTotal")).toHaveText("12");
  });
});

test.describe("NEXTGEN Supabase Edge Function security source guards",()=>{
  const configSource = readFileSync("admin/config.js", "utf8");
  const supabaseUrl = configSource.match(/url:\\s*"([^"]+)"/)?.[1];
  const publishableKey = configSource.match(/publishableKey:\\s*"([^"]+)"/)?.[1];
  const presenceSource = readFileSync("supabase/functions/nextgen-presence/index.ts", "utf8");
  const adminAiSource = readFileSync("supabase/functions/nextgen-admin-ai/index.ts", "utf8");
  const deployConfig = readFileSync("supabase/config.toml", "utf8");

  test("public browser config exposes only the expected Supabase endpoint and publishable key",()=>{
    expect(supabaseUrl).toBe("https://pmxplsuezcyxcvypvkmt.supabase.co");
    expect(publishableKey).toMatch(/^sb_publishable_/);
  });

  for (const [name, source, ownerRpc] of [
    ["nextgen-presence", presenceSource, "owner_presence_authorized"],
    ["nextgen-admin-ai", adminAiSource, "owner_admin_snapshot"]
  ] as const) {
    test(name + " keeps strict origin allowlist and preflight handling",()=>{
      expect(source).toContain("nextgen-9b6\\.pages\\.dev");
      expect(source).toContain('if (req.method === "OPTIONS")');
      expect(source).toContain("Origin not allowed.");
      expect(source).toContain("return reply(403");
    });

    test(name + " validates user JWT inside handler before protected operations",()=>{
      expect(source).toContain('startsWith("Bearer ")');
      expect(source).toContain("auth.getUser()");
      expect(source).toContain(ownerRpc);
      expect(source).toContain("return reply(401");
      expect(source).toContain("return reply(403");
    });
  }

  test("gateway pre-verification is disabled only for handlers with internal JWT validation",()=>{
    expect(deployConfig).toContain("[functions.nextgen-presence]\\nverify_jwt = false");
    expect(deployConfig).toContain("[functions.nextgen-admin-ai]\\nverify_jwt = false");
    expect(presenceSource).toContain("auth.getUser()");
    expect(adminAiSource).toContain("auth.getUser()");
  });
});
