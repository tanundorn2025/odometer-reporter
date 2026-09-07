export type FuelRecord = {
  region: string;
  group: string;
  branch: string;
  type: string;
  brand: string;
  model: string;
  fuel: string;
  plate: string;
  date: string;
  odo: number;
  amount: number;
};

export type Fill = {
  date: string;
  odo: number;
  amount: number;
  diff: number | null;
};

export type VehicleSummary = {
  plate: string;
  region: string;
  group: string;
  branch: string;
  type: string;
  brand: string;
  model: string;
  fuel: string;
  startDate: string;
  endDate: string;
  startOdo: number;
  endOdo: number;
  distance: number;
  fills: number;
  totalAmount: number;
  kmPerBaht: number;
  status: "ok" | "insufficient" | "abnormal";
};

export const records: FuelRecord[] = [];

export type Standards = { pricePerLiter: number; kmPerLiter: number };

export const DEFAULT_STANDARDS: Standards = { pricePerLiter: 32, kmPerLiter: 12 };

export type VehicleRow = VehicleSummary & {
  /** ค่าน้ำมันที่ควรจะเป็น จากระยะทางจริง */
  expectedAmount: number;
  /** ระยะทางที่ควรจะวิ่งได้ จากค่าน้ำมันจริง */
  expectedDistance: number;
  /** ค่าน้ำมันจริง - ค่าน้ำมันที่ควรจะเป็น */
  amountDiff: number;
  /** ระยะทางจริง - ระยะทางที่ควรจะเป็น */
  distanceDiff: number;
};

export function withStandards(list: VehicleSummary[], std: Standards): VehicleRow[] {
  const price = std.pricePerLiter > 0 ? std.pricePerLiter : 0;
  const kmpl = std.kmPerLiter > 0 ? std.kmPerLiter : 0;
  return list.map((v) => {
    const expectedAmount = kmpl > 0 ? (v.distance / kmpl) * price : 0;
    const expectedDistance = price > 0 ? (v.totalAmount / price) * kmpl : 0;
    return {
      ...v,
      expectedAmount,
      expectedDistance,
      amountDiff: v.totalAmount - expectedAmount,
      distanceDiff: v.distance - expectedDistance,
    };
  });
}

export function buildSummaries(rows: FuelRecord[]): VehicleSummary[] {
  const byPlate = new Map<string, FuelRecord[]>();
  for (const r of rows) {
    const list = byPlate.get(r.plate);
    if (list) list.push(r);
    else byPlate.set(r.plate, [r]);
  }

  const out: VehicleSummary[] = [];
  byPlate.forEach((list, plate) => {
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    // ตัดการเติมครั้งสุดท้ายออก เพราะน้ำมันครั้งสุดท้ายถูกใช้ข้ามไปช่วงถัดไป
    const win = sorted.length >= 2 ? sorted.slice(0, -1) : sorted;
    const first = sorted[0]!;
    const last = win[win.length - 1]!;
    const distance = last.odo - first.odo;
    const totalAmount = win.reduce((s, r) => s + (r.amount || 0), 0);
    const status: VehicleSummary["status"] =
      win.length < 2 ? "insufficient" : distance < 0 || distance > 10000 ? "abnormal" : "ok";
    out.push({
      plate,
      region: first.region,
      group: first.group,
      branch: first.branch,
      type: first.type,
      brand: first.brand,
      model: first.model,
      fuel: first.fuel,
      startDate: first.date,
      endDate: last.date,
      startOdo: first.odo,
      endOdo: last.odo,
      distance: status === "insufficient" ? 0 : distance,
      fills: win.length,
      totalAmount,
      kmPerBaht: totalAmount > 0 && distance > 0 ? distance / totalAmount : 0,
      status,
    });
  });

  return out.sort((a, b) => b.distance - a.distance);
}


export function fillsForPlate(rows: FuelRecord[], plate: string): Fill[] {
  const sorted = rows.filter((r) => r.plate === plate).sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map((r, i) => ({
    date: r.date,
    odo: r.odo,
    amount: r.amount,
    diff: i === 0 ? null : r.odo - sorted[i - 1]!.odo,
  }));
}

export type MonthRow = {
  month: string;
  startOdo: number;
  endOdo: number;
  distance: number;
  fills: number;
  amount: number;
};

/** สรุปรายเดือนของรถหนึ่งคัน โดยไมล์จบของเดือนก่อนหน้าเป็นไมล์ตั้งต้นของเดือนถัดไป */
export function monthlyForPlate(rows: FuelRecord[], plate: string): MonthRow[] {
  const sorted = rows.filter((r) => r.plate === plate).sort((a, b) => a.date.localeCompare(b.date));
  const out: MonthRow[] = [];
  let prevOdo: number | null = null;
  for (const r of sorted) {
    const month = r.date.slice(0, 7);
    let cur = out[out.length - 1];
    if (!cur || cur.month !== month) {
      cur = {
        month,
        startOdo: prevOdo ?? r.odo,
        endOdo: r.odo,
        distance: 0,
        fills: 0,
        amount: 0,
      };
      out.push(cur);
    }
    cur.endOdo = r.odo;
    cur.fills += 1;
    cur.amount += r.amount || 0;
    cur.distance = cur.endOdo - cur.startOdo;
    prevOdo = r.odo;
  }
  return out;
}

const THAI_MONTHS = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];

export function formatThaiMonth(ym: string): string {
  const [y, m] = ym.split("-");
  return `${THAI_MONTHS[Number(m) - 1] ?? m} ${y}`;
}

/** Format ISO date as Thai Buddhist-era short date (data already stores B.E. years). */
export function formatThaiDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  const months = [
    "ม.ค.",
    "ก.พ.",
    "มี.ค.",
    "เม.ย.",
    "พ.ค.",
    "มิ.ย.",
    "ก.ค.",
    "ส.ค.",
    "ก.ย.",
    "ต.ค.",
    "พ.ย.",
    "ธ.ค.",
  ];
  return `${Number(d)} ${months[Number(m) - 1]} ${y}`;
}

export const numberFmt = new Intl.NumberFormat("th-TH");
export const moneyFmt = new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });