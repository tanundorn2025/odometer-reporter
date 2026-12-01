import { Fragment, useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight, RotateCcw } from "lucide-react";
import {
  formatThaiMonth,
  resolveRates,
  type MonthStandard,
  type RateOverride,
  type Standards,
} from "@/lib/vehicle-report";

function RateInput({
  value,
  placeholder,
  step,
  ariaLabel,
  onChange,
}: {
  value: number | undefined;
  placeholder?: string;
  step: string;
  ariaLabel: string;
  onChange: (n: number | undefined) => void;
}) {
  const fmt = (v?: number) => (v && v > 0 ? String(v) : "");
  const [raw, setRaw] = useState(fmt(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setRaw(fmt(value));
  }, [value, focused]);

  return (
    <Input
      type="number"
      min={0}
      step={step}
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={raw}
      className="h-8 tabular-nums"
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        const v = e.target.value;
        setRaw(v);
        if (v.trim() === "") {
          onChange(undefined);
          return;
        }
        const n = Number(v);
        if (Number.isFinite(n) && n >= 0) onChange(n > 0 ? n : undefined);
      }}
      onBlur={() => {
        setFocused(false);
        setRaw(fmt(value));
      }}
    />
  );
}

type Tab = "default" | "byType" | "byMonth";
type RateField = keyof RateOverride;

function setField(cur: RateOverride | undefined, field: RateField, val: number | undefined): RateOverride | undefined {
  const next: RateOverride = { ...cur };
  if (val && val > 0) next[field] = val;
  else delete next[field];
  return Object.keys(next).length > 0 ? next : undefined;
}

function cleanMonth(m: MonthStandard): MonthStandard | undefined {
  const next: MonthStandard = {};
  if (m.pricePerLiter && m.pricePerLiter > 0) next.pricePerLiter = m.pricePerLiter;
  if (m.kmPerLiter && m.kmPerLiter > 0) next.kmPerLiter = m.kmPerLiter;
  if (m.byType && Object.keys(m.byType).length > 0) next.byType = m.byType;
  return Object.keys(next).length > 0 ? next : undefined;
}

export function StandardsCard({
  standards,
  setStandards,
  vehicleTypes,
  months,
}: {
  standards: Standards;
  setStandards: (s: Standards) => void;
  vehicleTypes: string[];
  months: string[];
}) {
  const [tab, setTab] = useState<Tab>("default");
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);

  const byType = standards.byType ?? {};
  const byMonth = standards.byMonth ?? {};
  const typeOverrideCount = Object.keys(byType).length;
  const monthOverrideCount = Object.keys(byMonth).length;

  const updateType = (type: string, field: RateField, val: number | undefined) => {
    const nextByType = { ...byType };
    const cleaned = setField(nextByType[type], field, val);
    if (cleaned) nextByType[type] = cleaned;
    else delete nextByType[type];
    setStandards({ ...standards, byType: nextByType });
  };

  const updateMonth = (month: string, field: RateField, val: number | undefined) => {
    const nextByMonth = { ...byMonth };
    const cur: MonthStandard = { ...nextByMonth[month] };
    if (val && val > 0) cur[field] = val;
    else delete cur[field];
    const cleaned = cleanMonth(cur);
    if (cleaned) nextByMonth[month] = cleaned;
    else delete nextByMonth[month];
    setStandards({ ...standards, byMonth: nextByMonth });
  };

  const updateMonthType = (month: string, type: string, field: RateField, val: number | undefined) => {
    const nextByMonth = { ...byMonth };
    const curMonth: MonthStandard = { ...nextByMonth[month] };
    const nextBt: Record<string, RateOverride> = { ...curMonth.byType };
    const cleanedRate = setField(nextBt[type], field, val);
    if (cleanedRate) nextBt[type] = cleanedRate;
    else delete nextBt[type];
    if (Object.keys(nextBt).length > 0) curMonth.byType = nextBt;
    else delete curMonth.byType;
    const cleaned = cleanMonth(curMonth);
    if (cleaned) nextByMonth[month] = cleaned;
    else delete nextByMonth[month];
    setStandards({ ...standards, byMonth: nextByMonth });
  };

  const hint = (n: number) => (n > 0 ? `ใช้ค่า ${n}` : "");

  return (
    <Card className="gap-3 border-border/70 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-foreground">ค่าที่กำหนด</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            กำหนดค่าเริ่มต้น แยกตามประเภทรถ และแยกรายเดือน (ช่องที่เว้นว่างจะใช้ค่าหลักโดยอัตโนมัติ)
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="โหมดกำหนดค่ามาตรฐาน">
          {([
            ["default", "ค่าเริ่มต้น"],
            ["byType", `แยกตามประเภทรถ${typeOverrideCount ? ` (${typeOverrideCount})` : ""}`],
            ["byMonth", `แยกรายเดือน${monthOverrideCount ? ` (${monthOverrideCount})` : ""}`],
          ] as const).map(([key, label]) => (
            <Button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              size="sm"
              variant={tab === key ? "default" : "outline"}
              onClick={() => setTab(key)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {tab === "default" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">ราคาน้ำมันต่อลิตร (บาท)</span>
            <RateInput
              ariaLabel="ราคาน้ำมันต่อลิตรค่าเริ่มต้น"
              step="0.01"
              value={standards.pricePerLiter}
              onChange={(n) => setStandards({ ...standards, pricePerLiter: n ?? 0 })}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">อัตราสิ้นเปลือง (กม./ลิตร)</span>
            <RateInput
              ariaLabel="อัตราสิ้นเปลืองค่าเริ่มต้น"
              step="0.1"
              value={standards.kmPerLiter}
              onChange={(n) => setStandards({ ...standards, kmPerLiter: n ?? 0 })}
            />
          </label>
        </div>
      )}

      {tab === "byType" && (
        <div className="space-y-2">
          {vehicleTypes.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              อัปโหลดไฟล์ข้อมูลก่อน เพื่อแสดงรายการประเภทรถสำหรับกำหนดค่าแยก
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  ใช้เป็นค่าหลักของแต่ละประเภทรถทุกเดือน (เว้นว่างเพื่อใช้ค่าเริ่มต้น)
                </p>
                {typeOverrideCount > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setStandards({ ...standards, byType: {} })}
                  >
                    <RotateCcw className="size-3.5" /> ล้างค่าแยกประเภท
                  </Button>
                )}
              </div>
              <div className="overflow-x-auto rounded-lg border border-border/70">
                <table className="w-full min-w-[460px] text-sm">
                  <thead className="bg-muted/50 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">ประเภทรถ</th>
                      <th className="px-3 py-2 text-left font-medium">ราคาน้ำมัน (บาท/ลิตร)</th>
                      <th className="px-3 py-2 text-left font-medium">อัตราสิ้นเปลือง (กม./ลิตร)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {vehicleTypes.map((type) => (
                      <tr key={type}>
                        <td className="px-3 py-1.5 font-medium text-foreground">{type}</td>
                        <td className="px-3 py-1.5">
                          <RateInput
                            ariaLabel={`ราคาน้ำมัน ${type}`}
                            step="0.01"
                            value={byType[type]?.pricePerLiter}
                            placeholder={hint(standards.pricePerLiter)}
                            onChange={(v) => updateType(type, "pricePerLiter", v)}
                          />
                        </td>
                        <td className="px-3 py-1.5">
                          <RateInput
                            ariaLabel={`อัตราสิ้นเปลือง ${type}`}
                            step="0.1"
                            value={byType[type]?.kmPerLiter}
                            placeholder={hint(standards.kmPerLiter)}
                            onChange={(v) => updateType(type, "kmPerLiter", v)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {tab === "byMonth" && (
        <div className="space-y-2">
          {months.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              อัปโหลดไฟล์ข้อมูลก่อน เพื่อแสดงรายการเดือนสำหรับกำหนดค่าแยก
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  กำหนดค่าน้ำมัน/อัตราสิ้นเปลืองของแต่ละเดือน และกด “แยกประเภทรถ” เพื่อระบุเฉพาะประเภทในเดือนนั้น
                </p>
                {monthOverrideCount > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setStandards({ ...standards, byMonth: {} })}
                  >
                    <RotateCcw className="size-3.5" /> ล้างค่ารายเดือน
                  </Button>
                )}
              </div>
              <div className="overflow-x-auto rounded-lg border border-border/70">
                <table className="w-full min-w-[560px] text-sm">
                  <thead className="bg-muted/50 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">เดือน</th>
                      <th className="px-3 py-2 text-left font-medium">ราคาน้ำมันกลางเดือน (บาท/ลิตร)</th>
                      <th className="px-3 py-2 text-left font-medium">อัตราสิ้นเปลืองกลางเดือน (กม./ลิตร)</th>
                      <th className="px-3 py-2 text-right font-medium">แยกประเภทรถ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {months.map((m) => {
                      const entry = byMonth[m];
                      const subCount = Object.keys(entry?.byType ?? {}).length;
                      const isOpen = expandedMonth === m;
                      return (
                        <Fragment key={m}>
                          <tr>
                            <td className="whitespace-nowrap px-3 py-1.5 font-medium text-foreground">
                              {formatThaiMonth(m)}
                            </td>
                            <td className="px-3 py-1.5">
                              <RateInput
                                ariaLabel={`ราคาน้ำมัน ${formatThaiMonth(m)}`}
                                step="0.01"
                                value={entry?.pricePerLiter}
                                placeholder={hint(standards.pricePerLiter)}
                                onChange={(v) => updateMonth(m, "pricePerLiter", v)}
                              />
                            </td>
                            <td className="px-3 py-1.5">
                              <RateInput
                                ariaLabel={`อัตราสิ้นเปลือง ${formatThaiMonth(m)}`}
                                step="0.1"
                                value={entry?.kmPerLiter}
                                placeholder={hint(standards.kmPerLiter)}
                                onChange={(v) => updateMonth(m, "kmPerLiter", v)}
                              />
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              {vehicleTypes.length > 0 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setExpandedMonth(isOpen ? null : m)}
                                >
                                  {isOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
                                  {subCount > 0 ? `กำหนดแล้ว (${subCount})` : "แยกประเภทรถ"}
                                </Button>
                              )}
                            </td>
                          </tr>
                          {isOpen &&
                            vehicleTypes.map((type) => {
                              const { byType: _omit, ...monthOnly } = entry ?? {};
                              const inherited = resolveRates(
                                { ...standards, byMonth: { ...byMonth, [m]: monthOnly } },
                                m,
                                type,
                              );
                              return (
                                <tr key={`${m}-${type}`} className="bg-muted/25">
                                  <td className="py-1.5 pl-8 pr-3 text-xs text-muted-foreground">↳ {type}</td>
                                  <td className="px-3 py-1.5">
                                    <RateInput
                                      ariaLabel={`ราคาน้ำมัน ${formatThaiMonth(m)} ${type}`}
                                      step="0.01"
                                      value={entry?.byType?.[type]?.pricePerLiter}
                                      placeholder={hint(inherited.pricePerLiter)}
                                      onChange={(v) => updateMonthType(m, type, "pricePerLiter", v)}
                                    />
                                  </td>
                                  <td className="px-3 py-1.5">
                                    <RateInput
                                      ariaLabel={`อัตราสิ้นเปลือง ${formatThaiMonth(m)} ${type}`}
                                      step="0.1"
                                      value={entry?.byType?.[type]?.kmPerLiter}
                                      placeholder={hint(inherited.kmPerLiter)}
                                      onChange={(v) => updateMonthType(m, type, "kmPerLiter", v)}
                                    />
                                  </td>
                                  <td />
                                </tr>
                              );
                            })}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </Card>
  );
}
