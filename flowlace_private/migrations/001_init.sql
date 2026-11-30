-- Flowlace Web — initial schema. NEVER edit a released migration: add a new numbered file instead.
-- Migrations only create or extend; they never drop tables or delete data.

CREATE TABLE IF NOT EXISTS meta (
  k VARCHAR(64) NOT NULL PRIMARY KEY,
  v TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO meta (k, v) VALUES ('seq', '0'), ('epoch', '1'), ('data_version', '4'), ('workspace_name', 'Flowlace'),
  ('workspace_id', CONCAT('web-', REPLACE(UUID(), '-', ''))), ('created_at', DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%sZ'));

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  name VARCHAR(120) NOT NULL,
  role ENUM('master','member') NOT NULL DEFAULT 'member',
  master_lock TINYINT NULL,                      -- 1 for the Master; UNIQUE => there can only be one Master
  password_hash VARCHAR(255) NOT NULL,
  active TINYINT NOT NULL DEFAULT 1,
  auth_version INT NOT NULL DEFAULT 1,           -- bumped on password change / deactivation: old sessions stop working
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  last_login_at DATETIME(3) NULL,
  UNIQUE KEY users_email (email),
  UNIQUE KEY users_one_master (master_lock),
  CONSTRAINT users_master_chk CHECK ((role = 'master' AND master_lock = 1) OR (role = 'member' AND master_lock IS NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  id_hash CHAR(64) NOT NULL PRIMARY KEY,         -- sha256 of the cookie token (the token itself is never stored)
  user_id INT UNSIGNED NOT NULL,
  csrf CHAR(43) NOT NULL,
  auth_version INT NOT NULL,
  created_at DATETIME(3) NOT NULL,
  last_seen_at DATETIME(3) NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  ip VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  KEY sessions_user (user_id),
  CONSTRAINT sessions_user_fk FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_access (
  user_id INT UNSIGNED NOT NULL,
  project_id VARCHAR(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  granted_by INT UNSIGNED NULL,
  granted_at DATETIME(3) NOT NULL,
  PRIMARY KEY (user_id, project_id),
  KEY project_access_project (project_id),
  CONSTRAINT project_access_user_fk FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS invitations (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  name VARCHAR(120) NULL,
  token_hash CHAR(64) NOT NULL,                  -- sha256 of the emailed token
  project_ids TEXT NOT NULL,                     -- JSON list
  invited_by INT UNSIGNED NULL,
  created_at DATETIME(3) NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  sent_at DATETIME(3) NULL,                      -- only set when the email was actually accepted by the mail server
  send_error VARCHAR(500) NULL,
  send_count INT NOT NULL DEFAULT 0,
  used_at DATETIME(3) NULL,
  used_by INT UNSIGNED NULL,
  revoked_at DATETIME(3) NULL,
  UNIQUE KEY invitations_token (token_hash),
  KEY invitations_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS password_resets (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  created_at DATETIME(3) NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  used_at DATETIME(3) NULL,
  ip VARCHAR(45) NULL,
  UNIQUE KEY password_resets_token (token_hash),
  KEY password_resets_user (user_id),
  CONSTRAINT password_resets_user_fk FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS throttle (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  bucket CHAR(40) NOT NULL,
  at DATETIME(3) NOT NULL,
  KEY throttle_bucket (bucket, at)
) ENGINE=InnoDB DEFAULT CHARSET=ascii;

CREATE TABLE IF NOT EXISTS audit_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  at DATETIME(3) NOT NULL,
  user_id INT UNSIGNED NULL,
  action VARCHAR(64) NOT NULL,
  detail TEXT NULL,
  ip VARCHAR(45) NULL,
  KEY audit_at (at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Workspace records: one row per project, task, deliverable, person… (data = canonical JSON of the record).
-- Positions, workflow layouts (card positions, zone and lane sizes, routes, bends, anchors) live inside the records,
-- never as array indexes. project_id is derived from the record (projects: own id; tasks etc.: projectId).
CREATE TABLE IF NOT EXISTS records (
  coll VARCHAR(40) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  id VARCHAR(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  data LONGTEXT NULL,
  version INT UNSIGNED NOT NULL,
  pos DOUBLE NULL,
  deleted TINYINT NOT NULL DEFAULT 0,
  seq BIGINT UNSIGNED NOT NULL,
  project_id VARCHAR(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,
  created_at DATETIME(3) NOT NULL,
  created_by INT UNSIGNED NULL,
  updated_at DATETIME(3) NOT NULL,
  updated_by INT UNSIGNED NULL,
  updated_by_name VARCHAR(120) NULL,
  PRIMARY KEY (coll, id),
  KEY records_seq (seq),
  KEY records_project (project_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS batches (
  seq BIGINT UNSIGNED NOT NULL PRIMARY KEY,
  op_id VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  at DATETIME(3) NOT NULL,
  user_id INT UNSIGNED NULL,
  n_ops INT NOT NULL,
  result LONGTEXT NOT NULL,
  UNIQUE KEY batches_op (op_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS changes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  seq BIGINT UNSIGNED NOT NULL,
  coll VARCHAR(40) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  rid VARCHAR(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  action VARCHAR(16) NOT NULL,
  version INT UNSIGNED NULL,
  label VARCHAR(200) NULL,
  project_id VARCHAR(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,
  old_project_id VARCHAR(120) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,   -- set when a record moved to another project
  at DATETIME(3) NOT NULL,
  user_id INT UNSIGNED NULL,
  user_name VARCHAR(120) NULL,
  KEY changes_seq (seq),
  KEY changes_rec (coll, rid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Personal settings per user (filters, column widths, saved views, favorites, preferences).
CREATE TABLE IF NOT EXISTS user_state (
  user_id INT UNSIGNED NOT NULL PRIMARY KEY,
  data LONGTEXT NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  CONSTRAINT user_state_user_fk FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
