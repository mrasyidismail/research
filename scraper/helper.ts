import pkg from "exceljs";
const { Workbook } = pkg;

export interface LaporanKeuanganDanTahunan {
    Search: Search;
    ResultCount: number;
    Results: Result[];
}

export interface Result {
    KodeEmiten: string;
    File_Modified: Date;
    Report_Period: null;
    Report_Year: string;
    NamaEmiten: string;
    Attachments: Attachment[];
}

export interface Attachment {
    Emiten_Code: string;
    File_ID: string;
    File_Modified: Date;
    File_Name: string;
    File_Path: string;
    File_Size: number;
    File_Type: string;
    Report_Period: null;
    Report_Type: string;
    Report_Year: string;
    NamaEmiten: string;
}




export interface Search {
    ReportType: string;
    KodeEmiten: null;
    Year: string;
    SortColumn: string;
    SortOrder: string;
    EmitenType: string;
    Periode: string;
    indexfrom: number;
    pagesize: number;
}


export async function getCompanyList(filePath: string): Promise<string[]> {
    const workbook = new Workbook();
    await workbook.xlsx.readFile(filePath);
    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) return [];
    let columnIndex = -1;
    const headerRow = worksheet.getRow(1);

    headerRow.eachCell((cell, colNumber) => {
        if (cell.text.trim() === "Kode Saham") {
            columnIndex = colNumber;
        }
    });

    if (columnIndex === -1) {
        throw new Error('Kolom "Kode Saham" tidak ditemukan');
    }

    const kodeSahamList: string[] = [];
    const column = worksheet.getColumn(columnIndex);

    column.eachCell((cell, rowNumber) => {
        if (rowNumber > 1) {
            kodeSahamList.push(cell.text.trim());
        }
    });

    console.log(`Total Emiten: ${kodeSahamList.length}`);

    return kodeSahamList;
}