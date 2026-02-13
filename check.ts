import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
dotenv.config();

const rootPath: string = process.env.DOWNLOAD_PATH as string;
const logFile: string = './audit.txt';

function checkFolderRecursive(dir: string, logStream: fs.WriteStream) {
    const items = fs.readdirSync(dir);

    const hasXlsx = items.some(f => f.toLowerCase().endsWith('.xlsx'));
    const hasPdf = items.some(f => f.toLowerCase().endsWith('.pdf'));
    const hasSubFolder = items.some(f => fs.statSync(path.join(dir, f)).isDirectory());

    if (!hasSubFolder || hasXlsx || hasPdf) {
        const status = `[${hasXlsx ? 'xlsx:✅' : 'xlsx:❌'}] [${hasPdf ? 'pdf:✅' : 'pdf:❌'}]`;
        const logLine = `${status} - ${dir}`;

        console.log(logLine);
        logStream.write(logLine + '\n');
    }

    items.forEach(item => {
        const fullPath = path.join(dir, item);
        if (fs.statSync(fullPath).isDirectory()) {
            checkFolderRecursive(fullPath, logStream);
        }
    });
}

const stream = fs.createWriteStream(logFile);
console.log(`🚀 Memulai Audit Folder: ${rootPath}\n`);
stream.write(`LAPORAN AUDIT FILE FINAL - ${new Date().toLocaleString()}\n${"=".repeat(50)}\n`);

try {
    checkFolderRecursive(rootPath, stream);
    console.log(`\n✨ Mantap Bang! Log aman di: ${logFile}`);
} catch (err) {
    console.error("Waduh, ada folder yang gak bisa dibuka:", err);
} finally {
    stream.end();
}
