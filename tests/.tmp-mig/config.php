<?php return [
    'app' => ['base_url' => 'http://127.0.0.1:8092/', 'env' => 'development'],
    'db' => ['host' => '127.0.0.1', 'port' => 3306, 'name' => 'flowlace_test2', 'user' => 'flowlace', 'pass' => 'devpass'],
    'mail' => ['transport' => 'outbox', 'from_email' => 'flowlace@example.test', 'from_name' => 'Flowlace test'],
    'security' => ['cookie_secure' => false],
    'paths' => ['storage' => '/home/claude/flowlace-web/tests/.tmp-mig/storage'],
  ];