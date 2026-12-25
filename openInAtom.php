<?php
echo shell_exec("node openInAtom.js");
echo shell_exec("atom ../".$_GET["path"]);
echo "atom ../".$_GET["path"];
