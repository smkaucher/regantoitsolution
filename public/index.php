<?php

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

// Determine if the application is in maintenance mode...
if (file_exists($maintenance = __DIR__.'/../storage/framework/maintenance.php')) {
    require $maintenance;
}

// Uploaded photos and videos. Normally the web server hands /storage/... out from public/storage (a link to
// storage/app/public). On a server where that link is missing, broken, or an old copied folder (typical after
// uploading a zip), the request reaches this file instead, and the upload is served from here. It runs before
// Laravel starts, so it also works with stale route/config caches and needs no command on the server.
$uri = rawurldecode((string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH));
$script = (string) ($_SERVER['SCRIPT_NAME'] ?? '');   // (php's built-in server can put the request path here instead)
$base = basename($script) === 'index.php' ? rtrim(str_replace('\\', '/', dirname($script)), '/') : '';
if (in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET', 'HEAD'], true) && str_starts_with($uri, $base . '/storage/')) {
    $root = realpath(__DIR__ . '/../storage/app/public');
    $file = $root ? realpath($root . '/' . substr($uri, strlen($base . '/storage/'))) : false;
    $types = ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'gif' => 'image/gif',
        'svg' => 'image/svg+xml', 'ico' => 'image/x-icon', 'mp4' => 'video/mp4', 'webm' => 'video/webm'];
    $type = $file ? ($types[strtolower(pathinfo($file, PATHINFO_EXTENSION))] ?? null) : null;
    if ($file && $type && is_file($file) && str_starts_with($file, $root . DIRECTORY_SEPARATOR)) {
        $size = filesize($file);
        $start = 0;
        $end = $size - 1;
        header('Content-Type: ' . $type);
        header('Cache-Control: public, max-age=31536000');
        header('X-Content-Type-Options: nosniff');
        // media-src / img-src 'self' are needed: with default-src 'none' alone, a video or image opened directly cannot load itself.
        header("Content-Security-Policy: default-src 'none'; media-src 'self'; img-src 'self'; style-src 'unsafe-inline'; sandbox");
        header('Accept-Ranges: bytes');
        // video seeking
        if (isset($_SERVER['HTTP_RANGE']) && preg_match('/^bytes=(\d*)-(\d*)$/', trim($_SERVER['HTTP_RANGE']), $m) && ($m[1] !== '' || $m[2] !== '')) {
            if ($m[1] === '') {
                $start = max(0, $size - (int) $m[2]);
            } else {
                $start = (int) $m[1];
                $end = $m[2] !== '' ? min((int) $m[2], $size - 1) : $end;
            }
            if ($start > $end || $start >= $size) {
                http_response_code(416);
                header("Content-Range: bytes */$size");
                exit;
            }
            http_response_code(206);
            header("Content-Range: bytes $start-$end/$size");
        }
        header('Content-Length: ' . ($end - $start + 1));
        if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
            $h = fopen($file, 'rb');
            fseek($h, $start);
            for ($left = $end - $start + 1; $left > 0 && !feof($h); $left -= 8192) {
                echo fread($h, min(8192, $left));
            }
            fclose($h);
        }
        exit;
    }
    http_response_code(404);
    exit('Not found');
}

// Register the Composer autoloader...
require __DIR__.'/../vendor/autoload.php';

// Bootstrap Laravel and handle the request...
/** @var Application $app */
$app = require_once __DIR__.'/../bootstrap/app.php';

$app->handleRequest(Request::capture());
