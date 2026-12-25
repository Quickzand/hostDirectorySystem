<?php
// Languages and Git status for one folder, as JSON.
require __DIR__ . '/lib.php';

const LANGUAGES = [
    'html' => 'HTML', 'htm' => 'HTML', 'css' => 'CSS', 'scss' => 'CSS', 'js' => 'JavaScript',
    'mjs' => 'JavaScript', 'jsx' => 'JavaScript', 'ts' => 'TypeScript', 'tsx' => 'TypeScript',
    'php' => 'PHP', 'py' => 'Python', 'swift' => 'Swift', 'java' => 'Java', 'kt' => 'Kotlin',
    'dart' => 'Dart', 'c' => 'C', 'h' => 'C', 'cpp' => 'C++', 'ino' => 'Arduino', 'cs' => 'C#',
    'go' => 'Go', 'rs' => 'Rust', 'rb' => 'Ruby', 'vue' => 'Vue', 'svelte' => 'Svelte',
    'glsl' => 'GLSL', 'sql' => 'SQL', 'sh' => 'Shell',
];
const SKIPPED = ['node_modules', 'vendor', 'dist', 'build', 'Pods', 'venv', '__pycache__'];
const MAX_FILES = 4000;

function languages(string $directory): array
{
    $walker = new RecursiveIteratorIterator(
        new RecursiveCallbackFilterIterator(
            new RecursiveDirectoryIterator($directory, FilesystemIterator::SKIP_DOTS),
            fn($file) => $file->getFilename()[0] !== '.' && !in_array($file->getFilename(), SKIPPED, true)
        ),
        RecursiveIteratorIterator::LEAVES_ONLY,
        RecursiveIteratorIterator::CATCH_GET_CHILD
    );
    $bytes = [];
    $seen = 0;
    foreach ($walker as $file) {
        if (++$seen > MAX_FILES) {
            break;
        }
        $extension = strtolower($file->getExtension());
        $minified = str_contains($file->getFilename(), '.min.');
        if (isset(LANGUAGES[$extension]) && !$minified && $file->isFile()) {
            $language = LANGUAGES[$extension];
            $bytes[$language] = ($bytes[$language] ?? 0) + $file->getSize();
        }
    }
    arsort($bytes);
    return array_slice(array_keys($bytes), 0, 3);
}

function gitStatus(string $directory): ?array
{
    if (!file_exists("$directory/.git")) {
        return null;
    }
    // An array command never goes through a shell, so folder names can't inject anything.
    $process = proc_open(
        ['/usr/bin/git', '--no-optional-locks', '-c', 'core.fsmonitor=false', '-C', $directory,
            'status', '--porcelain', '--branch'],
        [1 => ['pipe', 'w'], 2 => ['file', '/dev/null', 'w']],
        $pipes
    );
    if (!$process) {
        return null;
    }
    $lines = explode("\n", trim(stream_get_contents($pipes[1])));
    fclose($pipes[1]);
    if (proc_close($process) !== 0) {
        return null;
    }
    $header = preg_replace('/^## (No commits yet on )?/', '', array_shift($lines));
    preg_match('/ahead (\d+)/', $header, $ahead);
    preg_match('/behind (\d+)/', $header, $behind);
    return [
        'branch' => str_starts_with($header, 'HEAD (no branch)') ? 'detached' : explode('...', $header)[0],
        'changes' => count($lines),
        'ahead' => (int) ($ahead[1] ?? 0),
        'behind' => (int) ($behind[1] ?? 0),
    ];
}

$directory = requestedDirectory();
sendJson(['languages' => languages($directory), 'git' => gitStatus($directory)]);
