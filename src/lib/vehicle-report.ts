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
  expense: string;
};

export type Fill = {
  date: string;
  odo: number;
  amount: number;
  diff: number | null;
  /** การเติมครั้งสุดท้ายของช่วงข้อมูล ไม่ถูกนำมาคำนวณ */
  excluded?: boolean;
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
  /** จำนวนเงินที่นับ แยกตามเดือน (YYYY-MM) */
  monthAmounts: Record<string, number>;
  /** ระยะทางที่นับ แยกตามเดือน (YYYY-MM) */
  monthDistances: Record<string, number>;
  kmPerBaht: number;
  status: "ok" | "insufficient" | "abnormal";
};

export const records: FuelRecord[] = [];

export type RateOverride = {
  pricePerLiter?: number;
  kmPerLiter?: number;
};

export type MonthStandard = RateOverride & {
  byType?: Record<string, RateOverride>;
};

export type Standards = {
  /** ค่าเริ่มต้น ใช้เมื่อไม่ได้กำหนดเฉพาะประเภทรถ/เดือน */
  pricePerLiter: number;
  kmPerLiter: number;
  /** ค่ากำหนดแยกตามประเภทรถ (ใช้กับทุกเดือนหากเดือนนั้นไม่ได้กำหนดทับ) */
  byType?: Record<string, RateOverride>;
  /** ค่ากำหนดแยกรายเดือน (YYYY-MM) พร้อมกำหนดเจาะจงรายประเภทรถในเดือนนั้นได้ */
  byMonth?: Record<string, MonthStandard>;
};

export const DEFAULT_STANDARDS: Standards = {
  pricePerLiter: 32,
  kmPerLiter: 12,
  byType: {},
  byMonth: {},
};

export type VehicleRow = VehicleSummary & {
  /** ค่าน้ำมันที่ควรจะเป็น จากระยะทางจริง */
  expectedAmount: number;
  /** ระยะทางที่ควรจะวิ่งได้ จากค่าน้ำมันจริง */
  expectedDistance: number;
  /** ค่าน้ำมันจริง - ค่าน้ำมันที่ควรจะเป็น */
  amountDiff: number;
  /** ระยะทางจริง - ระยะทางที่ควรจะเป็น */
  distanceDiff: number;
  /** ค่าที่ใช้จริงในการคำนวณของรถคันนี้ */
  usedPricePerLiter: number;
  usedKmPerLiter: number;
};

const pos = (n?: number): number | null =>
  typeof n === "number" && Number.isFinite(n) && n > 0 ? n : null;

/** หาค่ามาตรฐานที่ใช้จริงสำหรับ (เดือน, ประเภทรถ) ตามลำดับความเฉพาะเจาะจง */
export function resolveRates(
  std: Standards,
  month: string | null,
  vehicleType: string,
): { pricePerLiter: number; kmPerLiter: number } {
  const mEntry = month ? std.byMonth?.[month] : undefined;
  const mtEntry = vehicleType ? mEntry?.byType?.[vehicleType] : undefined;
  const tEntry = vehicleType ? std.byType?.[vehicleType] : undefined;
  const pricePerLiter =
    pos(mtEntry?.pricePerLiter) ??
    pos(mEntry?.pricePerLiter) ??
    pos(tEntry?.pricePerLiter) ??
    pos(std.pricePerLiter) ??
    0;
  const kmPerLiter =
    pos(mtEntry?.kmPerLiter) ??
    pos(tEntry?.kmPerLiter) ??
    pos(mEntry?.kmPerLiter) ??
    pos(std.kmPerLiter) ??
    0;
  return { pricePerLiter, kmPerLiter };
}

export function withStandards(list: VehicleSummary[], std: Standards): VehicleRow[] {
  return list.map((v) => {
    let expectedAmount = 0;
    let weightedKmpl = 0;
    let totalDistWeight = 0;
    const distEntries = Object.entries(v.monthDistances ?? {});
    if (distEntries.length > 0) {
      for (const [m, dist] of distEntries) {
        const { pricePerLiter, kmPerLiter } = resolveRates(std, m, v.type);
        if (kmPerLiter > 0) expectedAmount += (dist / kmPerLiter) * pricePerLiter;
        if (dist > 0 && kmPerLiter > 0) {
          weightedKmpl += kmPerLiter * dist;
          totalDistWeight += dist;
        }
      }
    } else if (v.distance !== 0) {
      const { pricePerLiter, kmPerLiter } = resolveRates(std, v.startDate.slice(0, 7) || null, v.type);
      expectedAmount = kmPerLiter > 0 ? (v.distance / kmPerLiter) * pricePerLiter : 0;
    }

    let expectedDistance = 0;
    let weightedPrice = 0;
    let totalAmtWeight = 0;
    const amtEntries = Object.entries(v.monthAmounts ?? {});
    if (amtEntries.length > 0) {
      for (const [m, amt] of amtEntries) {
        const { pricePerLiter, kmPerLiter } = resolveRates(std, m, v.type);
        if (pricePerLiter > 0) expectedDistance += (amt / pricePerLiter) * kmPerLiter;
        if (amt > 0 && pricePerLiter > 0) {
          weightedPrice += pricePerLiter * amt;
          totalAmtWeight += amt;
        }
      }
    } else if (v.totalAmount > 0) {
      const { pricePerLiter, kmPerLiter } = resolveRates(std, v.startDate.slice(0, 7) || null, v.type);
      expectedDistance = pricePerLiter > 0 ? (v.totalAmount / pricePerLiter) * kmPerLiter : 0;
    }

    const fallback = resolveRates(std, v.startDate.slice(0, 7) || null, v.type);
    const usedPricePerLiter = totalAmtWeight > 0 ? weightedPrice / totalAmtWeight : fallback.pricePerLiter;
    const usedKmPerLiter = totalDistWeight > 0 ? weightedKmpl / totalDistWeight : fallback.kmPerLiter;
    return {
      ...v,
      expectedAmount,
      expectedDistance,
      amountDiff: v.totalAmount - expectedAmount,
      distanceDiff: v.distance - expectedDistance,
      usedPricePerLiter,
      usedKmPerLiter,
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
    const monthAmounts: Record<string, number> = {};
    for (const r of win) {
      const m = r.date.slice(0, 7);
      monthAmounts[m] = (monthAmounts[m] ?? 0) + (r.amount || 0);
    }
    const monthDistances: Record<string, number> = {};
    if (status !== "insufficient") {
      for (let i = 1; i < win.length; i++) {
        const m = win[i]!.date.slice(0, 7);
        const d = win[i]!.odo - win[i - 1]!.odo;
        monthDistances[m] = (monthDistances[m] ?? 0) + d;
      }
    }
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
      monthAmounts,
      monthDistances,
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
    excluded: sorted.length >= 2 && i === sorted.length - 1,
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

/**
 * สรุปรายเดือนของรถหนึ่งคัน
 * - เดือนแรก: ไมล์ตั้งต้น = การเติมครั้งแรกของเดือนนั้น
 * - เดือนถัดไป: ไมล์ตั้งต้น = การเติมครั้งสุดท้ายของเดือนก่อนหน้า
 * - ไมล์จบเดือน: ใช้การเติม "ครั้งรองสุดท้าย" ของเดือน (ตัดครั้งสุดท้ายออก เพราะน้ำมันถูกใช้ข้ามเดือน)
 */
export function monthlyForPlate(rows: FuelRecord[], plate: string): MonthRow[] {
  const sorted = rows.filter((r) => r.plate === plate).sort((a, b) => a.date.localeCompare(b.date));
  const byMonth = new Map<string, FuelRecord[]>();
  for (const r of sorted) {
    const m = r.date.slice(0, 7);
    const list = byMonth.get(m);
    if (list) list.push(r);
    else byMonth.set(m, [r]);
  }

  const out: MonthRow[] = [];
  let prevLastOdo: number | null = null;
  byMonth.forEach((list, month) => {
    const win = list.length >= 2 ? list.slice(0, -1) : list;
    const startOdo = prevLastOdo ?? list[0]!.odo;
    const endOdo = win[win.length - 1]!.odo;
    out.push({
      month,
      startOdo,
      endOdo,
      distance: endOdo - startOdo,
      fills: win.length,
      amount: win.reduce((s, r) => s + (r.amount || 0), 0),
    });
    prevLastOdo = list[list.length - 1]!.odo;
  });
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