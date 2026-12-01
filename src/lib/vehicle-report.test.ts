import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildSummaries,
  resolveRates,
  withStandards,
  type FuelRecord,
  type Standards,
} from "./vehicle-report";

const rec = (overrides: Partial<FuelRecord>): FuelRecord => ({
  region: "กลาง",
  group: "G1",
  branch: "B1",
  type: "รถกระบะ",
  brand: "Toyota",
  model: "Revo",
  fuel: "ดีเซล",
  plate: "กข-1001",
  date: "2569-04-05",
  odo: 1000,
  amount: 1000,
  expense: "ค่าน้ำมัน",
  ...overrides,
});

describe("per-type and per-month standards", () => {
  it("uses vehicle-type specific rates and falls back to default for other types", () => {
    const records: FuelRecord[] = [
      rec({ plate: "กข-1", type: "รถเก๋ง", date: "2569-04-01", odo: 1000, amount: 1500 }),
      rec({ plate: "กข-1", type: "รถเก๋ง", date: "2569-04-15", odo: 1600, amount: 1500 }),
      rec({ plate: "กข-1", type: "รถเก๋ง", date: "2569-04-29", odo: 2200, amount: 1500 }),
      rec({ plate: "ขค-2", type: "รถกระบะ", date: "2569-04-01", odo: 5000, amount: 1600 }),
      rec({ plate: "ขค-2", type: "รถกระบะ", date: "2569-04-15", odo: 5600, amount: 1600 }),
      rec({ plate: "ขค-2", type: "รถกระบะ", date: "2569-04-29", odo: 6200, amount: 1600 }),
    ];
    const std: Standards = {
      pricePerLiter: 32,
      kmPerLiter: 12,
      byType: { รถเก๋ง: { pricePerLiter: 38, kmPerLiter: 15 } },
    };
    const rows = withStandards(buildSummaries(records), std);
    const sedan = rows.find((r) => r.plate === "กข-1")!;
    const pickup = rows.find((r) => r.plate === "ขค-2")!;

    // รถเก๋ง: 600 km / 15 km/L * 38 = 1520 baht; 3000 baht / 38 * 15 = 1184.21 km
    assert.ok(Math.abs(sedan.expectedAmount - 1520) < 0.001);
    assert.ok(Math.abs(sedan.expectedDistance - (3000 / 38) * 15) < 0.001);
    // รถกระบะ falls back to default 32 / 12: 600 / 12 * 32 = 1600 baht; 3200 / 32 * 12 = 1200 km
    assert.ok(Math.abs(pickup.expectedAmount - 1600) < 0.001);
    assert.ok(Math.abs(pickup.expectedDistance - 1200) < 0.001);
  });

  it("applies distinct monthly rates across multi-month records", () => {
    const records: FuelRecord[] = [
      rec({ plate: "กข-1", type: "รถกระบะ", date: "2569-04-05", odo: 1000, amount: 900 }),
      rec({ plate: "กข-1", type: "รถกระบะ", date: "2569-04-20", odo: 1300, amount: 900 }),
      rec({ plate: "กข-1", type: "รถกระบะ", date: "2569-05-10", odo: 1900, amount: 1400 }),
      rec({ plate: "กข-1", type: "รถกระบะ", date: "2569-05-28", odo: 2500, amount: 1400 }),
    ];
    const std: Standards = {
      pricePerLiter: 32,
      kmPerLiter: 10,
      byMonth: {
        "2569-04": { pricePerLiter: 30 },
        "2569-05": { pricePerLiter: 35 },
      },
    };
    const [row] = withStandards(buildSummaries(records), std);
    // win = [Apr 5 (1000, 900), Apr 20 (1300, 900), May 10 (1900, 1400)]
    // Apr distance = 300 km @ 30/10 = 900 baht; May distance = 600 km @ 35/10 = 2100 baht -> 3000
    assert.ok(Math.abs(row!.expectedAmount - 3000) < 0.001);
    // Apr amount = 1800 / 30 * 10 = 600 km; May amount = 1400 / 35 * 10 = 400 km -> 1000
    assert.ok(Math.abs(row!.expectedDistance - 1000) < 0.001);
  });

  it("resolves month + vehicle-type override above month and vehicle-type defaults", () => {
    const std: Standards = {
      pricePerLiter: 32,
      kmPerLiter: 12,
      byType: { รถตู้: { pricePerLiter: 34, kmPerLiter: 10 } },
      byMonth: {
        "2569-05": {
          pricePerLiter: 36,
          byType: { รถตู้: { pricePerLiter: 37.5, kmPerLiter: 9 } },
        },
        "2569-06": {
          pricePerLiter: 35,
        },
      },
    };
    // Month + type explicit override wins for both
    assert.deepEqual(resolveRates(std, "2569-05", "รถตู้"), { pricePerLiter: 37.5, kmPerLiter: 9 });
    // Month price overrides type price, while type km/L is inherited when month km/L is unset
    assert.deepEqual(resolveRates(std, "2569-06", "รถตู้"), { pricePerLiter: 35, kmPerLiter: 10 });
    // Unconfigured month uses type defaults
    assert.deepEqual(resolveRates(std, "2569-07", "รถตู้"), { pricePerLiter: 34, kmPerLiter: 10 });
    // Legacy standards without byType/byMonth falls back to global defaults
    assert.deepEqual(resolveRates({ pricePerLiter: 32, kmPerLiter: 12 }, "2569-07", "รถตู้"), {
      pricePerLiter: 32,
      kmPerLiter: 12,
    });
  });
});