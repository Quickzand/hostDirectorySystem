<?php
if (isset($_GET["directory"])) {
    $basePath = "../" . $_GET["directory"];
    $dirs = scandir('../' . $_GET["directory"]);
} else {
    $basePath = '../~matthew';
    $dirs = scandir('../');
}
$files[] = array();

class File
{
    public $name;
    public $size;
    public $date;
    public $type;
    public $path;
    public $fileType;
    public $ext;
    public $icon;
}




foreach ($dirs as $dir) {
    if ($dir != "." && $dir != ".." && $dir != ".DS_Store") {
        $tempFile = new stdClass();
        $tempFile->path = $basePath . "/" . $dir;
        $tempFile->name = $dir;
        $tempFile->modifyDate = date("m/d/Y", filemtime($tempFile->path));
        if (is_dir($tempFile->path)) {
            $tempFile->type = "folder";
        } else {
            $tempFile->type = "file";
            $ext = pathinfo($tempFile->path, PATHINFO_EXTENSION);
            $tempFile->ext = $ext;
            $tempFile->icon = getFileIcon($ext);
        }
        array_push($files, $tempFile);
    }
}

function getFileIcon($ext)
{
    switch ($ext) {
        case "html":
        case "htm":
            return "fileIcons/html.png";
            break;
        case "php":
            return "fileIcons/php.png";
            break;
        case "txt":
            return "fileIcons/txt.png";
            break;
        case "css":
            return "fileIcons/css.png";
            break;
        case "js":
            return "fileIcons/js.png";
            break;
        case "jpg":
        case "jpeg":
        case "png":
        case "gif":
            return "fileIcons/image.png";
            break;
    }
}



print(json_encode($files));
