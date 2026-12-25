<?php
$saveTo = "openPathInVS.txt";
if(isset($_GET["filePath"])) {
    $filePath = $_GET["filePath"];
}
else {
    echo "Please enter a file path";
    exit;
}

file_put_contents($saveTo, $filePath);