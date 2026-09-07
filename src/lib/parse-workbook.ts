import * as XLSX from "xlsx";
import type { FuelRecord } from "./vehicle-report";

const KEYS: Record<keyof FuelRecord, string[]> = {
  region: ["ภาค"],
  group: ["กลุ่ม"],
  branch: ["สาขา"],
  type: ["ประเภทรถ"],
  brand: ["ยี่ห้อ"],
  model: ["รุ่น"],
  fuel: ["น้ำมัน"],
  plate: ["ทะเบียนรถ", "ทะเบียน"],
  date: ["วันที่ใช้งาน", "วันใช้งาน", "วันที่"],
  odo: ["เลขไมล์รถ", "เลขไมล์", "ไมล์รถ", "เลขไมล์สิ้นสุด", "เลขไมล์เริ่มต้น"],
  amount: ["จำนวนเงิน (บาท)", "จำนวนเงิน"],

};

const norm = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();

function toIso(v: unknown): string {
  if (v instanceof Date) {
    const p = (n: number) => String(n).padStart(2, "0");
    return `${v.getFullYear()}-${p(v.getMonth() + 1)}-${p(v.getDate())}`;
  }
  if (typeof v === "number") {
    const d = XLSX.SSF.parse_date_code(v);
    if (d) return `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
  }
  const s = norm(v);
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (m) return `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
  return s;
}

const toNum = (v: unknown) => {
  const n = Number(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

export type ParseResult = { records: FuelRecord[]; skipped: number };

export async function parseFuelWorkbook(file: File): Promise<ParseResult> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { cellDates: true });
  const sheet = wb.Sheets[wb.SheetNames[0]!];
  if (!sheet) throw new Error("ไม่พบชีตข้อมูลในไฟล์");

  const grid = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, blankrows: false, raw: true });
  const headerIdx = grid.findIndex((row) =>
    row?.some((c) => KEYS.plate.includes(norm(c))) && row.some((c) => KEYS.odo.includes(norm(c))),
  );
  if (headerIdx < 0) throw new Error('ไม่พบหัวตาราง "ทะเบียนรถ" และ "เลขไมล์รถ" ในไฟล์');

  const header = grid[headerIdx]!.map(norm);
  const col = (names: string[]) => header.findIndex((h) => names.includes(h));
  const idx = Object.fromEntries(
    (Object.keys(KEYS) as (keyof FuelRecord)[]).map((k) => [k, col(KEYS[k])]),
  ) as Record<keyof FuelRecord, number>;

  const pick = (row: unknown[], k: keyof FuelRecord) => (idx[k] >= 0 ? row[idx[k]] : "");

  const records: FuelRecord[] = [];
  let skipped = 0;
  for (const row of grid.slice(headerIdx + 1)) {
    if (!row || row.length === 0) continue;
    const plate = norm(pick(row, "plate"));
    const date = toIso(pick(row, "date"));
    const odo = toNum(pick(row, "odo"));
    if (!plate || !date || !odo) {
      if (row.some((c) => norm(c))) skipped++;
      continue;
    }
    records.push({
      region: norm(pick(row, "region")),
      group: norm(pick(row, "group")),
      branch: norm(pick(row, "branch")),
      type: norm(pick(row, "type")),
      brand: norm(pick(row, "brand")),
      model: norm(pick(row, "model")),
      fuel: norm(pick(row, "fuel")),
      plate,
      date,
      odo,
      amount: toNum(pick(row, "amount")),
    });
  }
  if (records.length === 0) throw new Error("ไม่พบข้อมูลที่ใช้งานได้ในไฟล์");
  return { records, skipped };
}
