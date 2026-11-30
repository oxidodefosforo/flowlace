<?php
declare(strict_types=1);
/* 002 — Companies, memberships, company roles with permissions, company creation codes.

   Safe on an existing installation and safe to run again after an interruption (every step checks first):
   - creates the initial company from the current workspace (same name, same change counter) and assigns EVERY existing
     record, change, preference, access, invitation and log line to it — ids, positions, routes and layouts untouched;
   - the existing Master account (identified by its id: the row with master_lock = 1) stays Platform Owner and becomes
     Company Owner of the initial company; nobody else becomes Platform Owner;
   - existing members become "Task Editor" of the initial company and keep exactly their projects;
   - pending invitations keep their projects and get the Task Editor role;
   - nothing is deleted; seed values never overwrite existing rows.
   bin/migrate.php --backup (and the installer) make a backup first. */

use Flowlace\{Db, Roles};

return function (\PDO $pdo): void {
    $db = (string)$pdo->query('SELECT DATABASE()')->fetchColumn();
    $hasCol = function (string $t, string $c) use ($pdo, $db): bool {
        $st = $pdo->prepare('SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?');
        $st->execute([$db, $t, $c]); return (int)$st->fetchColumn() > 0;
    };
    $pkCols = function (string $t) use ($pdo, $db): array {
        $st = $pdo->prepare("SELECT COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND CONSTRAINT_NAME = 'PRIMARY' ORDER BY ORDINAL_POSITION");
        $st->execute([$db, $t]); return $st->fetchAll(\PDO::FETCH_COLUMN);
    };
    $hasIndex = function (string $t, string $i) use ($pdo, $db): bool {
        $st = $pdo->prepare('SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?');
        $st->execute([$db, $t, $i]); return (int)$st->fetchColumn() > 0;
    };
    $now = gmdate('Y-m-d H:i:s');

    /* ---- new tables ---- */
    $pdo->exec("CREATE TABLE IF NOT EXISTS companies (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        status ENUM('active','suspended') NOT NULL DEFAULT 'active',
        seq BIGINT UNSIGNED NOT NULL DEFAULT 0,
        epoch INT UNSIGNED NOT NULL DEFAULT 1,
        data_version INT NOT NULL DEFAULT 4,
        created_at DATETIME(3) NOT NULL,
        created_by INT UNSIGNED NULL,
        created_with_code INT UNSIGNED NULL,
        suspended_at DATETIME(3) NULL,
        suspended_by INT UNSIGNED NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $pdo->exec("CREATE TABLE IF NOT EXISTS company_roles (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        company_id INT UNSIGNED NOT NULL,
        preset_key VARCHAR(40) NULL,
        name VARCHAR(80) NOT NULL,
        description VARCHAR(500) NOT NULL DEFAULT '',
        perms TEXT NOT NULL,
        is_protected TINYINT NOT NULL DEFAULT 0,
        created_at DATETIME(3) NOT NULL,
        updated_at DATETIME(3) NOT NULL,
        updated_by INT UNSIGNED NULL,
        UNIQUE KEY company_roles_name (company_id, name),
        KEY company_roles_company (company_id),
        CONSTRAINT company_roles_company_fk FOREIGN KEY (company_id) REFERENCES companies (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $pdo->exec("CREATE TABLE IF NOT EXISTS memberships (
        user_id INT UNSIGNED NOT NULL,
        company_id INT UNSIGNED NOT NULL,
        role_id INT UNSIGNED NOT NULL,
        status ENUM('active','inactive') NOT NULL DEFAULT 'active',
        created_at DATETIME(3) NOT NULL,
        updated_at DATETIME(3) NOT NULL,
        invited_by INT UNSIGNED NULL,
        PRIMARY KEY (user_id, company_id),
        KEY memberships_company (company_id),
        KEY memberships_role (role_id),
        CONSTRAINT memberships_user_fk FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT memberships_company_fk FOREIGN KEY (company_id) REFERENCES companies (id),
        CONSTRAINT memberships_role_fk FOREIGN KEY (role_id) REFERENCES company_roles (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $pdo->exec("CREATE TABLE IF NOT EXISTS company_codes (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        token_hash CHAR(64) NOT NULL,
        email VARCHAR(190) NULL,
        note VARCHAR(200) NULL,
        created_by INT UNSIGNED NULL,
        created_at DATETIME(3) NOT NULL,
        expires_at DATETIME(3) NOT NULL,
        revoked_at DATETIME(3) NULL,
        used_at DATETIME(3) NULL,
        used_by INT UNSIGNED NULL,
        company_id INT UNSIGNED NULL,
        UNIQUE KEY company_codes_token (token_hash)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $pdo->exec("CREATE TABLE IF NOT EXISTS platform_settings (
        k VARCHAR(64) NOT NULL PRIMARY KEY,
        v LONGTEXT NOT NULL,
        updated_at DATETIME(3) NOT NULL,
        updated_by INT UNSIGNED NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    /* ---- the initial company (once) ---- */
    $cid = (int)$pdo->query('SELECT MIN(id) FROM companies')->fetchColumn();
    if (!$cid) {
        $meta = fn($k, $d) => ($v = $pdo->query("SELECT v FROM meta WHERE k = " . $pdo->quote($k))->fetchColumn()) === false ? $d : $v;
        $master = $pdo->query("SELECT id FROM users WHERE master_lock = 1")->fetchColumn();
        $st = $pdo->prepare('INSERT INTO companies (name, status, seq, epoch, data_version, created_at, created_by) VALUES (?, \'active\', ?, ?, ?, ?, ?)');
        $st->execute([mb_substr((string)$meta('workspace_name', 'Flowlace'), 0, 120), (int)$meta('seq', 0), (int)$meta('epoch', 1), (int)$meta('data_version', 4), $now, $master ?: null]);
        $cid = (int)$pdo->lastInsertId();
    }

    /* ---- company_id on existing tables: added with the initial company as default, then the default is removed ---- */
    foreach (['records', 'changes', 'batches', 'user_state', 'project_access', 'invitations', 'audit_log'] as $t) {
        if (!$hasCol($t, 'company_id')) {
            $null = $t === 'audit_log' ? 'NULL' : 'NOT NULL';
            $pdo->exec("ALTER TABLE `$t` ADD COLUMN company_id INT UNSIGNED $null DEFAULT $cid FIRST");
            if ($t !== 'audit_log') $pdo->exec("ALTER TABLE `$t` ALTER company_id DROP DEFAULT");
            else $pdo->exec("ALTER TABLE `$t` ALTER company_id SET DEFAULT NULL");
        }
    }
    if ($pkCols('records') !== ['company_id', 'coll', 'id']) $pdo->exec('ALTER TABLE records DROP PRIMARY KEY, ADD PRIMARY KEY (company_id, coll, id)');
    if ($hasIndex('records', 'records_seq')) $pdo->exec('ALTER TABLE records DROP INDEX records_seq, ADD INDEX records_cseq (company_id, seq)');
    if ($hasIndex('records', 'records_project')) $pdo->exec('ALTER TABLE records DROP INDEX records_project, ADD INDEX records_cproject (company_id, project_id)');
    if ($hasIndex('changes', 'changes_seq')) $pdo->exec('ALTER TABLE changes DROP INDEX changes_seq, ADD INDEX changes_cseq (company_id, seq)');
    if ($hasIndex('changes', 'changes_rec')) $pdo->exec('ALTER TABLE changes DROP INDEX changes_rec, ADD INDEX changes_crec (company_id, coll, rid)');
    if ($pkCols('batches') !== ['company_id', 'seq']) $pdo->exec('ALTER TABLE batches DROP PRIMARY KEY, ADD PRIMARY KEY (company_id, seq)');
    if ($pkCols('user_state') !== ['user_id', 'company_id']) $pdo->exec('ALTER TABLE user_state DROP PRIMARY KEY, ADD PRIMARY KEY (user_id, company_id)');
    if (!$hasIndex('project_access', 'project_access_user')) $pdo->exec('ALTER TABLE project_access ADD INDEX project_access_user (user_id)');   // the user foreign key keeps an index
    if ($pkCols('project_access') !== ['company_id', 'user_id', 'project_id']) $pdo->exec('ALTER TABLE project_access DROP PRIMARY KEY, ADD PRIMARY KEY (company_id, user_id, project_id)');
    if ($hasIndex('project_access', 'project_access_project')) $pdo->exec('ALTER TABLE project_access DROP INDEX project_access_project, ADD INDEX project_access_cproject (company_id, project_id)');
    if (!$hasCol('invitations', 'role_id')) $pdo->exec('ALTER TABLE invitations ADD COLUMN role_id INT UNSIGNED NULL AFTER company_id');
    if (!$hasCol('sessions', 'company_id')) $pdo->exec('ALTER TABLE sessions ADD COLUMN company_id INT UNSIGNED NULL AFTER user_id');
    if (!$hasCol('users', 'last_company_id')) $pdo->exec('ALTER TABLE users ADD COLUMN last_company_id INT UNSIGNED NULL');

    /* ---- platform defaults: role templates for new companies (seeded once, never overwritten) ---- */
    $st = $pdo->prepare('INSERT IGNORE INTO platform_settings (k, v, updated_at) VALUES (?, ?, ?)');
    $st->execute(['role_templates', json_encode(Roles::builtinPresets(), JSON_UNESCAPED_UNICODE), $now]);

    /* ---- roles of every company that has none yet ---- */
    foreach ($pdo->query('SELECT id FROM companies')->fetchAll(\PDO::FETCH_COLUMN) as $c) {
        if (!(int)$pdo->query('SELECT COUNT(*) FROM company_roles WHERE company_id = ' . (int)$c)->fetchColumn()) Roles::createPresets((int)$c, $pdo);
    }
    $roleId = function (string $preset) use ($pdo, $cid): int {
        $st = $pdo->prepare('SELECT id FROM company_roles WHERE company_id = ? AND preset_key = ? ORDER BY id LIMIT 1');
        $st->execute([$cid, $preset]); return (int)$st->fetchColumn();
    };

    /* ---- memberships of the existing accounts in the initial company (only if they have none) ---- */
    $ins = $pdo->prepare('INSERT IGNORE INTO memberships (user_id, company_id, role_id, status, created_at, updated_at) VALUES (?, ?, ?, \'active\', ?, ?)');
    foreach ($pdo->query('SELECT id, role FROM users')->fetchAll(\PDO::FETCH_ASSOC) as $u) {
        $has = $pdo->prepare('SELECT COUNT(*) FROM memberships WHERE user_id = ?'); $has->execute([$u['id']]);
        if ((int)$has->fetchColumn()) continue;
        $ins->execute([$u['id'], $cid, $roleId($u['role'] === 'master' ? 'owner' : 'task_editor'), $now, $now]);
    }
    $pdo->prepare('UPDATE invitations SET role_id = ? WHERE role_id IS NULL AND company_id = ?')->execute([$roleId('task_editor'), $cid]);
    $pdo->prepare('UPDATE users SET last_company_id = ? WHERE last_company_id IS NULL')->execute([$cid]);
};
