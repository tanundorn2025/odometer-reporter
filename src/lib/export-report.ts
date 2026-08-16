import * as XLSX from "xlsx";
import type { FuelRecord, VehicleRow, VehicleSummary } from "./vehicle-report";

const HEAD = [
  "ทะเบียนรถ",
  "ประเภทรถ",
  "ยี่ห้อ",
  "รุ่น",
  "ภาค",
  "กลุ่ม",
  "สาขา",
  "วันเริ่ม",
  "วันจบ",
  "ไมล์เริ่ม",
  "ไมล์จบ",
  "ระยะทาง (กม.)",
  "จำนวนครั้งเติม",
  "ค่าน้ำมันรวม (บาท)",
  "ค่าน้ำมันที่ควรเป็น (บาท)",
  "ผลต่างค่าน้ำมัน (บาท)",
  "ระยะทางที่ควรเป็น (กม.)",
  "ผลต่างระยะทาง (กม.)",
  "หมายเหตุ",
];

const note = (s: VehicleSummary["status"]) =>
  s === "insufficient" ? "ข้อมูลไม่พอ" : s === "abnormal" ? "เลขไมล์ผิดปกติ" : "";

function rowsOf(list: VehicleRow[]) {
  return list.map((v) => [
    v.plate,
    v.type,
    v.brand,
    v.model,
    v.region,
    v.group,
    v.branch,
    v.startDate,
    v.endDate,
    v.startOdo,
    v.endOdo,
    v.distance,
    v.fills,
    v.totalAmount,
    Number(v.expectedAmount.toFixed(2)),
    Number((v.totalAmount - v.expectedAmount).toFixed(2)),
    Math.round(v.expectedDistance),
    Math.round(v.distanceDiff),
    note(v.status),
  ]);
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportCsv(list: VehicleRow[]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [HEAD, ...rowsOf(list)].map((r) => r.map(esc).join(",")).join("\r\n");
  download(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }), "รายงานระยะทางรถ.csv");
}

export function exportXlsx(list: VehicleRow[], records: FuelRecord[]) {
  const wb = XLSX.utils.book_new();
  const summary = XLSX.utils.aoa_to_sheet([HEAD, ...rowsOf(list)]);
  XLSX.utils.book_append_sheet(wb, summary, "สรุปรายคัน");

  const plates = new Set(list.map((v) => v.plate));
  const detailRows = records
    .filter((r) => plates.has(r.plate))
    .sort((a, b) => a.plate.localeCompare(b.plate) || a.date.localeCompare(b.date))
    .map((r) => [r.plate, r.branch, r.date, r.odo, r.amount]);
  const detail = XLSX.utils.aoa_to_sheet([
    ["ทะเบียนรถ", "สาขา", "วันที่ใช้งาน", "เลขไมล์รถ", "จำนวนเงิน (บาท)"],
    ...detailRows,
  ]);
  XLSX.utils.book_append_sheet(wb, detail, "รายละเอียดรายครั้ง");

  const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  download(
    new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    "รายงานระยะทางรถ.xlsx",
  );
}