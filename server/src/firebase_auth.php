<?php
declare(strict_types=1);

use Kreait\Firebase\Factory;

/** Verify a Firebase ID token using the Firebase Admin SDK. */
function verify_firebase_bearer_token(): array {
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (!preg_match('/^Bearer\s+(.+)$/i', trim($header), $matches)) {
        respond(401, ['error' => ['code' => 'AUTH_REQUIRED', 'message' => 'A Firebase ID token is required.']]);
    }
    $credentials = env_value('FIREBASE_CREDENTIALS');
    $autoload = dirname(__DIR__) . '/vendor/autoload.php';
    if (!$credentials || !is_file($credentials) || !is_file($autoload)) {
        respond(503, ['error' => ['code' => 'FIREBASE_NOT_CONFIGURED', 'message' => 'Firebase server verification is not configured.']]);
    }
    require_once $autoload;
    try {
        $auth = (new Factory())->withServiceAccount($credentials)->createAuth();
        $verified = $auth->verifyIdToken($matches[1]);
        $claims = $verified->claims()->all();
        $uid = $claims['sub'] ?? null;
        if (!is_string($uid) || $uid === '') {
            respond(401, ['error' => ['code' => 'INVALID_TOKEN', 'message' => 'The Firebase token is invalid.']]);
        }
        return ['uid' => $uid, 'claims' => $claims];
    } catch (Throwable $error) {
        error_log('[NEXTGEN] Firebase token verification failed: ' . $error->getMessage());
        respond(401, ['error' => ['code' => 'INVALID_TOKEN', 'message' => 'The Firebase token could not be verified.']]);
    }
}

/** Resolve Firebase identity only through an explicit trusted account link. */
function require_linked_firebase_user(PDO $pdo): array {
    $identity = verify_firebase_bearer_token();
    $stmt = $pdo->prepare(
        'SELECT u.id, u.email, u.full_name, u.status, r.code AS role
         FROM firebase_user_links f
         INNER JOIN users u ON u.id = f.user_id
         INNER JOIN roles r ON r.id = u.role_id
         WHERE f.firebase_uid = :uid AND f.revoked_at IS NULL
           AND u.status = \'active\' AND u.deleted_at IS NULL
         LIMIT 1'
    );
    $stmt->execute(['uid' => $identity['uid']]);
    $user = $stmt->fetch();
    if (!$user) {
        respond(403, ['error' => ['code' => 'ACCOUNT_NOT_LINKED', 'message' => 'This Firebase identity is not linked to an active NEXTGEN account.']]);
    }
    return $user;
}
