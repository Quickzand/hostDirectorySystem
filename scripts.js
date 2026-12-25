var xhttp = new XMLHttpRequest();
xhttp.onreadystatechange = function () {
	if (this.readyState == 4 && this.status == 200) {
		var directories = JSON.parse(this.responseText).directories;
		var files = JSON.parse(this.responseText).files;
		addDirectories(directories);
		addFiles(files);
	}
};
xhttp.open("GET", "getDirectories.php");
xhttp.send();

var subdirectory = "";

function changeDirectory(newLocation) {
	subdirectory += newLocation + "/";
	var xhttp = new XMLHttpRequest();
	xhttp.onreadystatechange = function () {
		if (this.readyState == 4 && this.status == 200) {
			var directories = JSON.parse(this.responseText).directories;
			var files = JSON.parse(this.responseText).files;
			console.log(subdirectory);
			if (subdirectory != "")
				document.getElementById("list").innerHTML =
					"<div class='listItem' style='text-align:center' onclick='goup()'> ^^GO UP^^ </div>";
			addDirectories(directories);
			addFiles(files);
		}
	};
	xhttp.open("GET", "getDirectories.php?subfolder=" + subdirectory);
	xhttp.send();
}

function goup() {
	subdirectory = subdirectory.slice(0, -1);
	while (
		subdirectory.charAt(subdirectory.length - 1) != "/" &&
		subdirectory.charAt(subdirectory.length - 1) != ""
	) {
		subdirectory = subdirectory.slice(0, -1);
	}
	var xhttp = new XMLHttpRequest();
	xhttp.onreadystatechange = function () {
		if (this.readyState == 4 && this.status == 200) {
			var directories = JSON.parse(this.responseText).directories;
			var files = JSON.parse(this.responseText).files;
			console.log(subdirectory);
			//if (subdirectory != "") document.getElementById("list").innerHTML = "<div class='listItem' style='text-align:center' onclick='goup()'> ^^GO UP^^ </div>";
			addDirectories(directories);
			addFiles(files);
		}
	};
	if (subdirectory == "") {
		xhttp.open("GET", "getDirectories.php");
	} else {
		xhttp.open("GET", "getDirectories.php?subfolder=" + subdirectory);
	}

	xhttp.send();
}

function addDirectories(directories) {
	for (var i = 0; i < directories.length; i++) {
		document.getElementById("list").innerHTML +=
			"<div class='listItemContainer'> <div class='folderIcon'> </div> <div class='listItem' onclick='changeDirectory(\"" +
			directories[i] +
			"\")'>" +
			directories[i] +
			"</div> <div class='atomIcon'></div> </div>";
	}
}

function addFiles(fileList) {
	for (var i = 0; i < fileList.length; i++) {
		document.getElementById("list").innerHTML +=
			"<div class='listItemContainer'> <div class='fileIcon'> </div> <div class='listItem' onclick='openFile(\"" +
			fileList[i] +
			"\")'>" +
			fileList[i] +
			"</div> <div class='atomIcon' onclick='openInAtom(\"" +
			fileList[i] +
			"\")'></div> </div>";
	}
}

function openFile(fName) {
	window.location.replace("../" + subdirectory + fName);
}

function openInAtom(newLocation) {
	subdirectory += newLocation;
	var express = require("express"),
		list = require("openInAtom.js").Request; // see  template

	var app = express.createServer();

	app.use(express.static(__dirname + "/public")); // exposes index.html, per below

	app.get("/request", function (req, res) {
		// run your request.js script
		// when index.html makes the ajax call to www.yoursite.com/request, this runs
		// you can also require your request.js as a module (above) and call on that:
		res.send(list.getList()); // try res.json() if getList() returns an object or array
	});
}
