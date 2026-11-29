<?php
/* Flowlace Web API entry point — the only PHP file inside public_html.
   All code, configuration and data live in the private folder (outside public_html), by default:
     <public_html>/../flowlace_private
   To use another place, create api/private-path.php containing:  <?php return '/absolute/path/to/flowlace_private';  */
declare(strict_types=1);
$private = is_file(__DIR__ . '/private-path.php') ? require __DIR__ . '/private-path.php' : (getenv('FLOWLACE_PRIVATE') ?: dirname(__DIR__, 2) . '/flowlace_private');
if (!is_file($private . '/src/bootstrap.php')) {
    http_response_code(500); header('Content-Type: application/json');
    echo '{"ok":false,"kind":"error","message":"Flowlace is not installed correctly: the private folder was not found."}';
    exit;
}
require $private . '/src/bootstrap.php';
try { Flowlace\Api::handle(); }
catch (Throwable $e) {
    http_response_code(500); header('Content-Type: application/json');
    echo json_encode(['ok' => false, 'kind' => 'error', 'message' => 'Server configuration error: ' . (str_contains($e->getMessage(), 'config') ? $e->getMessage() : 'see the error log.')]);
    Flowlace\log_error('boot: ' . $e->getMessage());
}
