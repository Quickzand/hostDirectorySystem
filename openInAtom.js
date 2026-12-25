const exec = require('child_process').exec;
var currentPath = process.cwd();
console.log(__dirname)
const myShellScript = exec('atom ' + __dirname);
myShellScript.stdout.on('data', (data) => {
  console.log(data);
  // do whatever you want here with data
});
myShellScript.stderr.on('data', (data) => {
  console.error(data);
});