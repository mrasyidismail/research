import pkg from "exceljs";
const { Workbook } = pkg;
import puppeteer from "puppeteer";
import * as fs from "fs";
import path from "path";
import { getCompanyList, type LaporanKeuanganDanTahunan } from "./helper.ts";
import * as dotenv from 'dotenv';
dotenv.config();

const year = process.env.YEAR;
const origin = "https://www.idx.co.id";
const reportPageUrl = `${origin}/id/perusahaan-tercatat/laporan-keuangan-dan-tahunan`;
const downloadRoot = `${process.env.DOWNLOAD_PATH}/${year}`;
const workbook = new Workbook();
const filePath = process.env.FILE_PATH as string;
const reportType = process.env.REPORT_TYPE;

(async () => {
    const emittenList = await getCompanyList(filePath);
    const browser = await puppeteer.launch({ headless: "new" });
    const dataPage = await browser.newPage();
    const downloadPage = await browser.newPage();

    await setPageHeaders(dataPage, reportPageUrl);
    await setPageHeaders(downloadPage, reportPageUrl);

    try {
        await dataPage.goto(reportPageUrl, { waitUntil: "networkidle2" });
        await downloadPage.goto(origin, { waitUntil: "networkidle2" });

        for (const element of emittenList) {
            const report = await fetchReport(dataPage, element);
            await downloadAttachments(downloadPage, report, downloadRoot);
        }
    } finally {
        await browser.close();
    }
})();

async function setPageHeaders(page: puppeteer.Page, referer: string) {
    await page.setUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36"
    );
    await page.setExtraHTTPHeaders({
        "accept-language": "en-GB,en-US;q=0.9,en;q=0.8",
        "cache-control": "no-cache",
        pragma: "no-cache",
        referer,
    });
}

async function fetchReport(page: puppeteer.Page, kodeEmiten: string) {
    const url = `${origin}/primary/ListedCompany/GetFinancialReport?indexFrom=1&pageSize=12&year=${year}&reportType=${reportType}&EmitenType=s&periode=audit&kodeEmiten=${kodeEmiten}&SortColumn=KodeEmiten&SortOrder=asc`;
    const response = await page.goto(url, { waitUntil: "networkidle2" });

    if (!response || !response.ok()) {
        const status = response?.status() ?? 0;
        const statusText = response?.statusText() ?? "Unknown error";
        throw new Error(`Fetch failed: ${status} ${statusText}`);
    }

    return response.json() as Promise<LaporanKeuanganDanTahunan>;
}

async function downloadAttachments(
    page: puppeteer.Page,
    report: LaporanKeuanganDanTahunan,
    rootDir: string
) {
    try {
        for (const result of report.Results) {
            const emittenDir = path.join(rootDir, result.KodeEmiten);
            await fs.promises.mkdir(emittenDir, { recursive: true });

            for (const attachment of result.Attachments) {
                const fileUrl = `${origin}${attachment.File_Path}`;
                const fileName = toSafeFileName(
                    attachment.File_Name ||
                    `${attachment.File_ID}${attachment.File_Type || ".pdf"}`
                );
                const targetPath = path.join(emittenDir, fileName);
                await download(page, fileUrl, targetPath);
            }
        }
    } catch (error) {
        console.log("Error download for: " + error);
    }
}

async function download(
    page: puppeteer.Page,
    fileUrl: string,
    targetPath: string
) {
    const base64 = await page.evaluate(async (url, referer) => {
        const response = await fetch(url, {
            headers: {
                accept: "application/pdf,application/octet-stream,*/*",
                referer,
            },
            credentials: "include",
        });

        if (!response.ok) {
            throw new Error(`Fetch failed: ${response.status} ${response.statusText}`);
        }

        const buffer = new Uint8Array(await response.arrayBuffer());
        let binary = "";
        const chunkSize = 0x8000;
        for (let i = 0; i < buffer.length; i += chunkSize) {
            const chunk = buffer.subarray(i, i + chunkSize);
            binary += String.fromCharCode(...chunk);
        }

        return btoa(binary);
    }, fileUrl, reportPageUrl);

    const buffer = Buffer.from(base64, "base64");

    await fs.promises.writeFile(targetPath, buffer);
    console.log(`Downloaded ${targetPath}`);
}

function toSafeFileName(name: string) {
    const sanitized = name.replace(/[\x00-\x1F<>:"/\\|?*]+/g, "_").trim();
    return sanitized.length > 0 ? sanitized : "file.pdf";
}