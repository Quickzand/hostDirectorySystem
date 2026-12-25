<?php
// Lists one folder inside Sites as JSON.
require __DIR__ . '/lib.php';

$directory = requestedDirectory();
$atRoot = $directory === sitesRoot();
$names = scandir($directory);
if ($names === false) {
    sendJson(['error' => 'That folder could not be read.'], 403);
}

// A folder's own date ignores edits to the files in it, so look one level down.
function lastEdited(string $folder): int
{
    $latest = 0;
    foreach (@scandir($folder) ?: [] as $name) {
        if (!in_array($name, IGNORED, true) && $name !== '.git') {
            $latest = max($latest, (int) @filemtime("$folder/$name"));
        }
    }
    return $latest ?: (int) @filemtime($folder);
}

$files = [];
foreach ($names as $name) {
    if (in_array($name, IGNORED, true)) {
        continue;
    }
    $path = "$directory/$name";
    $isFolder = is_dir($path);
    $preview = "previews/$name.jpg";
    $files[] = [
        'name' => $name,
        'type' => $isFolder ? 'folder' : 'file',
        'size' => $isFolder ? null : (int) @filesize($path),
        'modified' => $isFolder && $atRoot ? lastEdited($path) : (int) @filemtime($path),
        'hasSite' => $isFolder && (is_file("$path/index.html") || is_file("$path/index.php")),
        'preview' => $atRoot && $isFolder && is_file(__DIR__ . "/$preview")
            ? 'previews/' . rawurlencode($name) . '.jpg?v=' . filemtime(__DIR__ . "/$preview")
            : null,
    ];
}

sendJson(['path' => $directory, 'files' => $files]);
