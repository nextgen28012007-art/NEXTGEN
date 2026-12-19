-- NEXTGEN Firebase identity mapping. Import AFTER 001_identity_schema.sql.
-- Additive migration; do not auto-link accounts by email alone.
SET NAMES utf8mb4;
CREATE TABLE IF NOT EXISTS firebase_user_links (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  firebase_uid VARCHAR(128) NOT NULL,
  provider VARCHAR(40) NOT NULL DEFAULT 'firebase',
  linked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_firebase_uid (firebase_uid),
  UNIQUE KEY uq_firebase_user_provider (user_id, provider),
  KEY idx_firebase_links_user (user_id),
  CONSTRAINT fk_firebase_link_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_device_tokens (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  platform ENUM('web','android','ios') NOT NULL,
  last_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_device_token_hash (token_hash),
  KEY idx_device_tokens_user (user_id, revoked_at),
  CONSTRAINT fk_device_token_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
