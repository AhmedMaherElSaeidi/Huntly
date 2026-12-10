import ExcelJS from "exceljs";
import { jobId } from "./jobId";

/** Collect job IDs from every LinkedIn job link found in the given .xlsx files. */
export async function idsFromWorkbooks(files) {
  const ids = new Set();
  for (const file of files) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    wb.eachSheet((ws) => ws.eachRow((row) => row.eachCell((cell) => {
      const v = cell.value;
      const text = typeof v === "string" ? v : v?.hyperlink || v?.text || "";
      if (typeof text === "string" && text.includes("linkedin.com/jobs/view")) ids.add(jobId(text));
    })));
  }
  return ids;
}
