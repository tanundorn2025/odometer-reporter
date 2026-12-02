import * as XLSX from "xlsx";
import {
  formatThaiDate,
  moneyFmt,
  numberFmt,
  type FuelRecord,
  type VehicleRow,
  type VehicleSummary,
} from "./vehicle-report";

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

const htmlEscape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const signed = (value: number, formatter: Intl.NumberFormat) =>
  `${value > 0 ? "+" : ""}${formatter.format(value)}`;

function htmlRowsOf(list: VehicleRow[]) {
  return list.map((v) => [
    v.plate,
    v.type,
    v.brand,
    v.model,
    v.region,
    v.group,
    v.branch,
    formatThaiDate(v.startDate),
    formatThaiDate(v.endDate),
    numberFmt.format(v.startOdo),
    numberFmt.format(v.endOdo),
    numberFmt.format(v.distance),
    numberFmt.format(v.fills),
    moneyFmt.format(v.totalAmount),
    moneyFmt.format(v.expectedAmount),
    signed(v.amountDiff, moneyFmt),
    numberFmt.format(Math.round(v.expectedDistance)),
    signed(Math.round(v.distanceDiff), numberFmt),
    note(v.status),
  ]);
}

export function exportHtml(list: VehicleRow[]) {
  const headers = HEAD.map((heading) => `<th scope="col">${htmlEscape(heading)}</th>`).join("");
  const body = htmlRowsOf(list)
    .map((row) => `<tr>${row.map((value, index) => `<td${index >= 9 && index < 18 ? ' class="numeric"' : ""}>${htmlEscape(String(value))}</td>`).join("")}</tr>`)
    .join("");
  const emptyRow = `<tr><td class="empty" colspan="${HEAD.length}">ไม่พบข้อมูลตามเงื่อนไขที่เลือก</td></tr>`;
  const createdAt = new Date().toLocaleString("th-TH");
  const html = `<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>รายงานระยะทางวิ่งรถ</title>
  <style>
    :root { color-scheme: light; font-family: "Tahoma", "Noto Sans Thai", sans-serif; color: #202a32; background: #fff; }
    body { margin: 0; padding: 28px; }
    header { margin-bottom: 20px; border-bottom: 2px solid #315b50; padding-bottom: 14px; }
    h1 { margin: 0 0 8px; font-size: 24px; }
    .meta { display: flex; flex-wrap: wrap; gap: 8px 24px; color: #53616b; font-size: 13px; }
    .table-wrap { overflow: auto; }
    table { width: 100%; min-width: 1500px; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #d6dde0; padding: 7px 8px; text-align: left; white-space: nowrap; }
    th { background: #eaf0ed; color: #213b34; font-weight: 700; }
    tbody tr:nth-child(even) { background: #f6f8f7; }
    td.numeric { text-align: right; font-variant-numeric: tabular-nums; }
    td.empty { padding: 28px; text-align: center; color: #53616b; }
    @media print {
      @page { size: landscape; margin: 9mm; }
      body { padding: 0; }
      h1 { font-size: 17px; }
      .table-wrap { overflow: visible; }
      table { width: 100%; min-width: 0; font-size: 7pt; }
      th, td { padding: 4px; white-space: normal; }
      thead { display: table-header-group; }
      tr { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <header>
    <h1>รายงานระยะทางวิ่งรถ</h1>
    <div class="meta"><span>จำนวนรถ: ${list.length.toLocaleString("th-TH")} คัน</span><span>จัดทำเมื่อ: ${htmlEscape(createdAt)}</span></div>
  </header>
  <div class="table-wrap">
    <table>
      <thead><tr>${headers}</tr></thead>
      <tbody>${body || emptyRow}</tbody>
    </table>
  </div>
</body>
</html>`;
  download(new Blob([html], { type: "text/html;charset=utf-8" }), "รายงานระยะทางรถ.html");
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