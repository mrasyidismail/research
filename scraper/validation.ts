import * as fs from "fs/promises";
import * as path from "path";
import { fileURLToPath } from "url";
import * as dotenv from 'dotenv';
import  { getCompanyList } from "./helper.ts";
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);



async function validateEmiten(
    tahunList: string[],
    filePathExcel: string,
    baseDir: string
) {
    const emitenExcel = await getCompanyList(filePathExcel);

    for (const tahun of tahunList) {
        const tahunDir = path.join(baseDir, tahun);
        let folderEmiten: string[] = [];
        try {
            folderEmiten = (await fs.readdir(tahunDir, { withFileTypes: true }))
                .filter((dirent) => dirent.isDirectory())
                .map((dirent) => dirent.name);
        } catch (err) {
            console.error(`Gagal baca folder tahun ${tahun}:`, err);
            continue;
        }

        const tidakAda = emitenExcel.filter(
            (kode) => !folderEmiten.includes(kode)
        );

        console.log(`Tahun ${tahun} - Emiten yang TIDAK ADA:`);
        console.log(tidakAda.join(", ") || "Semua ada");
        console.log("=====================================");
    }
}

const tahunList = ["2022", "2023", "2024"];
const filePathExcel = process.env.FILE_PATH as string;
const baseDir = path.join(__dirname, process.env.DOWNLOAD_PATH as string);

validateEmiten(tahunList, filePathExcel, baseDir);