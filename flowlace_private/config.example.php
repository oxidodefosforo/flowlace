<?php
/* Flowlace Web configuration.
   Copy this file to config.php IN THE SAME PRIVATE FOLDER (flowlace_private/config.php, outside public_html)
   and fill in the values. config.php holds secrets: never commit it, never put it inside public_html.
   Recommended permissions on the server: chmod 600 config.php */
return [
    'app' => [
        // Public address of the site, with https and a trailing slash. Invitation and password links use it.
        'base_url' => 'https://flowlace.example.com/',
        // 'production' on the server. 'development' only on your own computer (shows error details, allows http cookies,
        // shows the test link when an email goes to the development outbox).
        'env' => 'production',
    ],

    'db' => [
        // Hostinger: hPanel → Databases → MySQL Databases. Host is usually 'localhost'.
        'host' => 'localhost',
        'port' => 3306,
        'name' => 'u123456789_flowlace',
        'user' => 'u123456789_flowlace',
        'pass' => 'CHANGE-ME',
        // 'socket' => '/run/mysqld/mysqld.sock',   // optional, instead of host/port
    ],

    'mail' => [
        // 'smtp'   = really send emails (production)
        // 'outbox' = development/testing: nothing is sent; each email is saved in storage/outbox/*.eml
        'transport' => 'smtp',
        // Hostinger email: smtp.hostinger.com, port 465 with 'ssl' (or 587 with 'tls'); the mailbox and its password.
        'host' => 'smtp.hostinger.com',
        'port' => 465,
        'secure' => 'ssl',            // 'ssl' (implicit TLS, port 465) or 'tls' (STARTTLS, port 587)
        'username' => 'flowlace@example.com',
        'password' => 'CHANGE-ME',
        'from_email' => 'flowlace@example.com',   // must be the same mailbox (or an alias of it) for SPF/DKIM to pass
        'from_name' => 'Flowlace',
    ],

    'security' => [
        'invite_hours' => 168,        // invitation links expire after 7 days
        'reset_minutes' => 60,        // password reset links expire after 1 hour
        'session_days' => 30,         // a sign-in lasts at most 30 days…
        'session_idle_hours' => 168,  // …and ends after 7 days without use
        'password_min' => 10,
        'cookie_name' => 'flowlace_session',
        'cookie_secure' => true,      // keep true: the site must use HTTPS
        'trust_proxy' => false,       // true only behind a reverse proxy/CDN that sets X-Forwarded-For / -Proto
        // Browser installation of the Master (only if you have no SSH). Put a long random value (40+ characters),
        // open https://your-site/?install once, then DELETE this line. Ignored when a Master already exists.
        'install_key' => '',
    ],

    'paths' => [
        // Private storage (backups, development outbox, error logs). Default: flowlace_private/storage
        // 'storage' => '/home/u123456789/domains/example.com/flowlace_private/storage',
    ],
];
