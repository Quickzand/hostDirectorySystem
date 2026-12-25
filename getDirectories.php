<?php
if (isset($_GET["subfolder"])) {
    $dirs = scandir('../' . $_GET["subfolder"]);
} else {
    $dirs = scandir('../');
}
$toPrint = '{"directories":[';
$directories = '';
$files = '';
foreach ($dirs as $folder) {
    if (is_dir('../'.$folder)) {
        $directories .= '"' . $folder . '"' . ',';
    } else {
        $files .= '"' . $folder . '"' . ',';
    }
}
$toPrint .= $directories;
$toPrint = substr_replace($toPrint, '', -1);
$toPrint .= '],"files":[' . $files;



$toPrint = str_replace('".",', '', $toPrint);
$toPrint = str_replace('"..",', '', $toPrint);
$toPrint = str_replace('".DS_Store",', '', $toPrint);
$toPrint = substr_replace($toPrint, '', -1);
$toPrint .= ']}';
echo $toPrint;
