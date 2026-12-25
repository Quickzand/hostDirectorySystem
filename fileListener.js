let fs = require('fs');
const {
    exec
} = require("child_process");

// File path to what contains the file to open
let filePath = './openPathInVS.txt';

// Read what is in the file
function getFileToOpen(callback) {
    fs.readFile(filePath, 'utf8', (err, data) => {
        if (err) throw err;
        callback(data);
    });
}


// Takes in a file path and opens the path in vs code
function openFile(path) {
    exec("code " + path, (error, stdout, stderr) => {
        if (error) {
            console.error(`exec error: ${error}`);
            return;
        }
        console.log(`stdout: ${stdout}`);
        console.log(`stderr: ${stderr}`);
    });
}

// When the file is changed, open the file
fs.watch(filePath, (eventType, filename) => {
    getFileToOpen((data) => {
        openFile(data);
    });
});