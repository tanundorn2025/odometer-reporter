import * as XLSX from "xlsx";

export type UsageKind = "usage" | "expense";

export type UsageRecord = {
  carId: string;
  plate: string;
  region: string;
  group: string;
  branch: string;
  type: string;
  brand: string;
  model: string;
  recorder: string;
  date: string;
  kind: UsageKind;
  detail: string;
  expenseType: string;
  docNo: string;
  amount: number;
  startOdo: number;
  endOdo: number;
  prevOdo: number;
  distance: number;
  status: string;
};

const norm = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();

const toNum = (v: unknown) => {
  const n = Number(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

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
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (m) return `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
  return s;
}

const HEADERS: Record<keyof UsageRecord, string[]> = {
  carId: ["รหัสรถ"],
  plate: ["ทะเบียนรถ", "ทะเบียน"],
  region: ["ภาค", "ภูมิภาค"],
  group: ["กลุ่ม"],
  branch: ["สาขา"],
  type: ["ประเภทรถ"],
  brand: ["ยี่ห้อ"],
  model: ["รุ่น"],
  recorder: ["ผู้บันทึก"],
  date: ["วันที่", "วันที่ใช้งาน"],
  kind: ["ประเภทข้อมูล"],
  detail: ["รายละเอียด"],
  expenseType: ["ประเภทค่าใช้จ่าย"],
  docNo: ["เลขที่เอกสาร"],
  amount: ["จำนวนเงิน", "จำนวนเงิน (บาท)"],
  startOdo: ["เลขไมล์เริ่มต้น"],
  endOdo: ["เลขไมล์สิ้นสุด"],
  prevOdo: ["เลขไมล์ครั้งก่อน"],
  distance: ["ระยะทาง"],
  status: ["สถานะตรวจสอบ"],
};

export type UsageParseResult = { records: UsageRecord[]; skipped: number };

export async function parseUsageWorkbook(file: File): Promise<UsageParseResult> {
  const wb = XLSX.read(await file.arrayBuffer(), { cellDates: true });

  for (const name of wb.SheetNames) {
    const sheet = wb.Sheets[name];
    if (!sheet) continue;
    const grid = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, blankrows: false, raw: true });
    const headerIdx = grid.findIndex(
      (row) =>
        row?.some((c) => HEADERS.kind.includes(norm(c))) &&
        row.some((c) => HEADERS.plate.includes(norm(c))),
    );
    if (headerIdx < 0) continue;

    const header = grid[headerIdx]!.map(norm);
    const idx = Object.fromEntries(
      (Object.keys(HEADERS) as (keyof UsageRecord)[]).map((k) => [
        k,
        header.findIndex((h) => HEADERS[k].includes(h)),
      ]),
    ) as Record<keyof UsageRecord, number>;
    const pick = (row: unknown[], k: keyof UsageRecord) => (idx[k] >= 0 ? row[idx[k]] : "");

    const records: UsageRecord[] = [];
    let skipped = 0;
    for (const row of grid.slice(headerIdx + 1)) {
      if (!row || row.length === 0) continue;
      const plate = norm(pick(row, "plate"));
      const date = toIso(pick(row, "date"));
      const rawKind = norm(pick(row, "kind"));
      if (!plate || !date || !rawKind) {
        if (row.some((c) => norm(c))) skipped++;
        continue;
      }
      records.push({
        carId: norm(pick(row, "carId")),
        plate,
        region: norm(pick(row, "region")),
        group: norm(pick(row, "group")),
        branch: norm(pick(row, "branch")),
        type: norm(pick(row, "type")),
        brand: norm(pick(row, "brand")),
        model: norm(pick(row, "model")),
        recorder: norm(pick(row, "recorder")),
        date,
        kind: rawKind.includes("ค่าใช้จ่าย") ? "expense" : "usage",
        detail: norm(pick(row, "detail")),
        expenseType: norm(pick(row, "expenseType")),
        docNo: norm(pick(row, "docNo")),
        amount: toNum(pick(row, "amount")),
        startOdo: toNum(pick(row, "startOdo")),
        endOdo: toNum(pick(row, "endOdo")),
        prevOdo: toNum(pick(row, "prevOdo")),
        distance: toNum(pick(row, "distance")),
        status: norm(pick(row, "status")),
      });
    }
    if (records.length === 0) throw new Error("ไม่พบข้อมูลที่ใช้งานได้ในไฟล์");
    return { records, skipped };
  }
  throw new Error('ไม่พบหัวตาราง "ประเภทข้อมูล" และ "ทะเบียนรถ" ในไฟล์');
}

/** สรุปการใช้รถรายคัน (เฉพาะแถวประเภทข้อมูล = การใช้รถ) */
export type UsageSummary = {
  plate: string;
  region: string;
  group: string;
  branch: string;
  type: string;
  model: string;
  entries: number;
  activeDays: number;
  idleDays: number;
  distance: number;
  maxDistance: number;
  startOdo: number;
  endOdo: number;
  startDate: string;
  endDate: string;
  abnormal: number;
  amount: number;
};

export type ExpenseSummary = {
  plate: string;
  region: string;
  group: string;
  branch: string;
  type: string;
  model: string;
  items: number;
  fuelAmount: number;
  repairAmount: number;
  otherAmount: number;
  totalAmount: number;
};

const byPlate = (rows: UsageRecord[]) => {
  const map = new Map<string, UsageRecord[]>();
  for (const r of rows) {
    const list = map.get(r.plate);
    if (list) list.push(r);
    else map.set(r.plate, [r]);
  }
  return map;
};

export function buildUsageSummaries(rows: UsageRecord[]): UsageSummary[] {
  const out: UsageSummary[] = [];
  byPlate(rows.filter((r) => r.kind === "usage")).forEach((list, plate) => {
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    const first = sorted[0]!;
    const last = sorted[sorted.length - 1]!;
    const active = sorted.filter((r) => r.distance > 0);
    out.push({
      plate,
      region: first.region,
      group: first.group,
      branch: first.branch,
      type: first.type,
      model: first.model,
      entries: sorted.length,
      activeDays: active.length,
      idleDays: sorted.length - active.length,
      distance: sorted.reduce((s, r) => s + Math.max(r.distance, 0), 0),
      maxDistance: active.reduce((m, r) => Math.max(m, r.distance), 0),
      startOdo: first.startOdo || first.endOdo,
      endOdo: last.endOdo,
      startDate: first.date,
      endDate: last.date,
      abnormal: sorted.filter((r) => r.status && r.status !== "ปกติ").length,
      amount: sorted.reduce((s, r) => s + r.amount, 0),
    });
  });
  return out.sort((a, b) => b.distance - a.distance);
}

export const expenseGroupOf = (expenseType: string): "fuel" | "repair" | "other" =>
  expenseType.includes("ค่าน้ำมัน") ? "fuel" : expenseType.includes("ซ่อม") ? "repair" : "other";

export function buildExpenseSummaries(rows: UsageRecord[]): ExpenseSummary[] {
  const out: ExpenseSummary[] = [];
  byPlate(rows.filter((r) => r.kind === "expense")).forEach((list, plate) => {
    const first = list[0]!;
    const sum = (g: "fuel" | "repair" | "other") =>
      list.filter((r) => expenseGroupOf(r.expenseType) === g).reduce((s, r) => s + r.amount, 0);
    const fuelAmount = sum("fuel");
    const repairAmount = sum("repair");
    const otherAmount = sum("other");
    out.push({
      plate,
      region: first.region,
      group: first.group,
      branch: first.branch,
      type: first.type,
      model: first.model,
      items: list.length,
      fuelAmount,
      repairAmount,
      otherAmount,
      totalAmount: fuelAmount + repairAmount + otherAmount,
    });
  });
  return out.sort((a, b) => b.totalAmount - a.totalAmount);
}