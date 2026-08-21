import * as XLSX from "xlsx";
import type { ExpenseSummary, UsageRecord, UsageSummary } from "./usage-report";

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const USAGE_HEAD = [
  "ทะเบียนรถ", "ประเภทรถ", "รุ่น", "ภาค", "กลุ่ม", "สาขา", "วันเริ่ม", "วันจบ",
  "ไมล์เริ่ม", "ไมล์จบ", "ระยะทางรวม (กม.)", "จำนวนรายการ", "วันที่ใช้งานจริง", "วันที่ไม่ได้ใช้",
  "ระยะทางสูงสุด/วัน", "จำนวนเงิน (บาท)", "รายการผิดปกติ",
];

const usageRows = (l: UsageSummary[]) =>
  l.map((v) => [
    v.plate, v.type, v.model, v.region, v.group, v.branch, v.startDate, v.endDate,
    v.startOdo, v.endOdo, v.distance, v.entries, v.activeDays, v.idleDays, v.maxDistance,
    Number(v.amount.toFixed(2)), v.abnormal,
  ]);

const EXPENSE_HEAD = [
  "ทะเบียนรถ", "ประเภทรถ", "รุ่น", "ภาค", "กลุ่ม", "สาขา", "จำนวนรายการ",
  "ค่าน้ำมัน (บาท)", "ค่าซ่อมแซม (บาท)", "อื่นๆ (บาท)", "รวม (บาท)",
];

const expenseRows = (l: ExpenseSummary[]) =>
  l.map((v) => [
    v.plate, v.type, v.model, v.region, v.group, v.branch, v.items,
    Number(v.fuelAmount.toFixed(2)), Number(v.repairAmount.toFixed(2)),
    Number(v.otherAmount.toFixed(2)), Number(v.totalAmount.toFixed(2)),
  ]);

export function exportUsageCsv(head: string[], rows: (string | number)[][], filename: string) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [head, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
  download(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }), filename);
}

export const usageCsv = (list: UsageSummary[]) =>
  exportUsageCsv(USAGE_HEAD, usageRows(list), "สรุปการใช้รถรายคัน.csv");

export const expenseCsv = (list: ExpenseSummary[]) =>
  exportUsageCsv(EXPENSE_HEAD, expenseRows(list), "สรุปค่าใช้จ่ายรายคัน.csv");

export function exportUsageXlsx(
  usage: UsageSummary[],
  expense: ExpenseSummary[],
  records: UsageRecord[],
) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([USAGE_HEAD, ...usageRows(usage)]),
    "สรุปการใช้รถ",
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([EXPENSE_HEAD, ...expenseRows(expense)]),
    "สรุปค่าใช้จ่าย",
  );

  const usageDetail = records
    .filter((r) => r.kind === "usage")
    .map((r) => [r.plate, r.branch, r.date, r.detail, r.startOdo, r.endOdo, r.distance, r.status, r.recorder]);
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([
      ["ทะเบียนรถ", "สาขา", "วันที่", "รายละเอียด", "ไมล์เริ่มต้น", "ไมล์สิ้นสุด", "ระยะทาง (กม.)", "สถานะตรวจสอบ", "ผู้บันทึก"],
      ...usageDetail,
    ]),
    "รายการใช้รถ",
  );

  const expenseDetail = records
    .filter((r) => r.kind === "expense")
    .map((r) => [r.plate, r.branch, r.date, r.expenseType, r.detail, r.amount, r.docNo, r.recorder]);
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([
      ["ทะเบียนรถ", "สาขา", "วันที่", "ประเภทค่าใช้จ่าย", "รายละเอียด", "จำนวนเงิน (บาท)", "เลขที่เอกสาร", "ผู้บันทึก"],
      ...expenseDetail,
    ]),
    "รายการค่าใช้จ่าย",
  );

  const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  download(
    new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    "รายงานการใช้รถสาขา.xlsx",
  );
}