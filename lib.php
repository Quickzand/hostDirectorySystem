<?php
// Shared helpers for the JSON endpoints.
ini_set('display_errors', '0');

const IGNORED = ['.', '..', '.DS_Store'];

function sendJson($data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_INVALID_UTF8_SUBSTITUTE | JSON_UNESCAPED_SLASHES);
    exit;
}

function sitesRoot(): string
{
    return realpath(__DIR__ . '/..');
}

// Turns ?directory=... into a real folder, refusing anything outside Sites.
// realpath() resolves both ".." and symlinks before the check.
function requestedDirectory(): string
{
    $relative = $_GET['directory'] ?? '';
    if (!is_string($relative) || str_contains($relative, "\0")) {
        sendJson(['error' => 'Invalid folder.'], 400);
    }
    $root = sitesRoot();
    $path = realpath($root . '/' . $relative);
    $inside = $path !== false && ($path === $root || str_starts_with($path, $root . '/'));
    if (!$inside || !is_dir($path)) {
        sendJson(['error' => 'That folder does not exist in Sites.'], 404);
    }
    return $path;
}
