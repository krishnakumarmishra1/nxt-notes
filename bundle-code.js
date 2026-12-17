import fs from 'fs';
import path from 'path';

const outputFileName = 'NXT_Notes_Clean_Source_Codes.txt';
const rootFilesToInclude = ['package.json', 'vite.config.js', 'index.html'];
const allowedExtensions = ['.jsx', '.js', '.css'];

const ignoreDirs = ['node_modules', '.git', 'dist', 'build', 'public', 'assets'];
const ignoreFiles = [outputFileName, 'bundle-code.js', 'package-lock.json', 'README.md', '.gitignore', '.env'];

function getSourceFiles(dirPath, arrayOfFiles) {
  try {
    const files = fs.readdirSync(dirPath);
    arrayOfFiles = arrayOfFiles || [];

    files.forEach((file) => {
      if (ignoreDirs.includes(file)) return;
      const fullPath = path.join(dirPath, file);
      if (fs.statSync(fullPath).isDirectory()) {
        arrayOfFiles = getSourceFiles(fullPath, arrayOfFiles);
      } else {
        const ext = path.extname(file);
        if (allowedExtensions.includes(ext) && !ignoreFiles.includes(file)) {
          arrayOfFiles.push(fullPath);
        }
      }
    });
  } catch (err) {
    console.error(`Error reading path ${dirPath}:`, err);
  }
  return arrayOfFiles;
}

let output = "==================================================\n";
output += " NXT NOTES - CLEAN SOURCE CODE BUNDLE (NO JUNK)\n";
output += "==================================================\n\n";

// 1. Root configuration files
rootFilesToInclude.forEach((file) => {
  if (fs.existsSync(file)) {
    output += `\n--------------------------------------------------\n`;
    output += `FILE LOCATION: ./${file}\n`;
    output += `--------------------------------------------------\n\n`;
    output += fs.readFileSync(file, 'utf8');
    output += "\n\n";
  }
});

// 2. Scan 'src' directory for source code only
if (fs.existsSync('src')) {
  const sourceFiles = getSourceFiles('src');
  sourceFiles.forEach((filePath) => {
    output += `\n--------------------------------------------------\n`;
    output += `FILE LOCATION: ./${filePath.replace(/\\/g, '/')}\n`;
    output += `--------------------------------------------------\n\n`;
    output += fs.readFileSync(filePath, 'utf8');
    output += "\n\n";
  });
};

fs.writeFileSync(outputFileName, output, 'utf8');
console.log(`\n[SUCCESS] Clean source codes bundled into: ${outputFileName}\n`);