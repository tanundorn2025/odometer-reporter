import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, FileSpreadsheet, Search } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { UsageUploadCard } from "@/components/usage/UsageUploadCard";
import { DataTable, useTableRows, type Column } from "@/components/usage/DataTable";
import {
  buildExpenseSummaries,
  buildUsageSummaries,
  expenseGroupOf,
  type ExpenseSummary,
  type UsageRecord,
  type UsageSummary,
} from "@/lib/usage-report";
import { expenseCsv, exportUsageXlsx, usageCsv } from "@/lib/export-usage";
import { formatThaiDate, moneyFmt, numberFmt } from "@/lib/vehicle-report";

const title = "รายงานการใช้รถสาขา & ค่าใช้จ่าย";
const description =
  "วิเคราะห์ข้อมูลการใช้รถสาขา แยกประเภทข้อมูล “การใช้รถ” และ “ค่าใช้จ่าย” ออกจากกัน พร้อมเรียง กรอง ค้นหา และส่งออก Excel";

export const Route = createFileRoute("/usage")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: UsagePage,
});

const DETAIL_LIMIT = 500;

const usageColumns: Column<UsageSummary>[] = [
  { key: "plate", label: "ทะเบียนรถ", sortValue: (r) => r.plate, text: (r) => r.plate },
  { key: "type", label: "ประเภท/รุ่น", sortValue: (r) => r.type, text: (r) => `${r.type} · ${r.model}` },
  { key: "region", label: "ภาค", sortValue: (r) => r.region, text: (r) => r.region },
  { key: "group", label: "กลุ่ม", sortValue: (r) => r.group, text: (r) => r.group },
  { key: "branch", label: "สาขา", sortValue: (r) => r.branch, text: (r) => r.branch },
  { key: "startDate", label: "วันเริ่ม", sortValue: (r) => r.startDate, text: (r) => formatThaiDate(r.startDate) },
  { key: "endDate", label: "วันจบ", sortValue: (r) => r.endDate, text: (r) => formatThaiDate(r.endDate) },
  { key: "startOdo", label: "ไมล์เริ่ม", numeric: true, sortValue: (r) => r.startOdo, text: (r) => numberFmt.format(r.startOdo) },
  { key: "endOdo", label: "ไมล์จบ", numeric: true, sortValue: (r) => r.endOdo, text: (r) => numberFmt.format(r.endOdo) },
  { key: "distance", label: "ระยะทางรวม (กม.)", numeric: true, sortValue: (r) => r.distance, text: (r) => numberFmt.format(r.distance), className: "font-semibold" },
  { key: "entries", label: "จำนวนรายการ", numeric: true, sortValue: (r) => r.entries, text: (r) => numberFmt.format(r.entries) },
  { key: "activeDays", label: "วันที่ใช้จริง", numeric: true, sortValue: (r) => r.activeDays, text: (r) => numberFmt.format(r.activeDays) },
  { key: "idleDays", label: "วันที่ไม่ได้ใช้", numeric: true, sortValue: (r) => r.idleDays, text: (r) => numberFmt.format(r.idleDays) },
  { key: "maxDistance", label: "สูงสุด/วัน (กม.)", numeric: true, sortValue: (r) => r.maxDistance, text: (r) => numberFmt.format(r.maxDistance) },
  { key: "amount", label: "จำนวนเงิน (บาท)", numeric: true, sortValue: (r) => r.amount, text: (r) => moneyFmt.format(r.amount), className: "font-semibold" },
  {
    key: "abnormal",
    label: "รายการผิดปกติ",
    numeric: true,
    sortValue: (r) => r.abnormal,
    text: (r) => String(r.abnormal),
    render: (r) =>
      r.abnormal > 0 ? <Badge variant="destructive">{numberFmt.format(r.abnormal)}</Badge> : "—",
  },
];

const usageDetailColumns: Column<UsageRecord>[] = [
  { key: "plate", label: "ทะเบียนรถ", sortValue: (r) => r.plate, text: (r) => r.plate },
  { key: "date", label: "วันที่", sortValue: (r) => r.date, text: (r) => formatThaiDate(r.date) },
  { key: "branch", label: "สาขา", sortValue: (r) => r.branch, text: (r) => r.branch },
  { key: "detail", label: "รายละเอียด", sortValue: (r) => r.detail, text: (r) => r.detail, className: "max-w-[360px] truncate whitespace-nowrap" },
  { key: "startOdo", label: "ไมล์เริ่มต้น", numeric: true, sortValue: (r) => r.startOdo, text: (r) => numberFmt.format(r.startOdo) },
  { key: "endOdo", label: "ไมล์สิ้นสุด", numeric: true, sortValue: (r) => r.endOdo, text: (r) => numberFmt.format(r.endOdo) },
  { key: "distance", label: "ระยะทาง (กม.)", numeric: true, sortValue: (r) => r.distance, text: (r) => numberFmt.format(r.distance) },
  { key: "amount", label: "จำนวนเงิน (บาท)", numeric: true, sortValue: (r) => r.amount, text: (r) => moneyFmt.format(r.amount) },
  { key: "status", label: "สถานะตรวจสอบ", sortValue: (r) => r.status, text: (r) => r.status || "—" },
  { key: "recorder", label: "ผู้บันทึก", sortValue: (r) => r.recorder, text: (r) => r.recorder },
];

const expenseColumns: Column<ExpenseSummary>[] = [
  { key: "plate", label: "ทะเบียนรถ", sortValue: (r) => r.plate, text: (r) => r.plate },
  { key: "type", label: "ประเภท/รุ่น", sortValue: (r) => r.type, text: (r) => `${r.type} · ${r.model}` },
  { key: "region", label: "ภาค", sortValue: (r) => r.region, text: (r) => r.region },
  { key: "group", label: "กลุ่ม", sortValue: (r) => r.group, text: (r) => r.group },
  { key: "branch", label: "สาขา", sortValue: (r) => r.branch, text: (r) => r.branch },
  { key: "items", label: "จำนวนรายการ", numeric: true, sortValue: (r) => r.items, text: (r) => numberFmt.format(r.items) },
  { key: "fuelAmount", label: "ค่าน้ำมัน (บาท)", numeric: true, sortValue: (r) => r.fuelAmount, text: (r) => moneyFmt.format(r.fuelAmount) },
  { key: "repairAmount", label: "ค่าซ่อมแซม (บาท)", numeric: true, sortValue: (r) => r.repairAmount, text: (r) => moneyFmt.format(r.repairAmount) },
  { key: "otherAmount", label: "อื่นๆ (บาท)", numeric: true, sortValue: (r) => r.otherAmount, text: (r) => moneyFmt.format(r.otherAmount) },
  { key: "totalAmount", label: "รวม (บาท)", numeric: true, sortValue: (r) => r.totalAmount, text: (r) => moneyFmt.format(r.totalAmount), className: "font-semibold" },
];

const expenseDetailColumns: Column<UsageRecord>[] = [
  { key: "plate", label: "ทะเบียนรถ", sortValue: (r) => r.plate, text: (r) => r.plate },
  { key: "date", label: "วันที่", sortValue: (r) => r.date, text: (r) => formatThaiDate(r.date) },
  { key: "branch", label: "สาขา", sortValue: (r) => r.branch, text: (r) => r.branch },
  { key: "expenseType", label: "ประเภทค่าใช้จ่าย", sortValue: (r) => r.expenseType, text: (r) => r.expenseType || "—" },
  { key: "detail", label: "รายละเอียด", sortValue: (r) => r.detail, text: (r) => r.detail, className: "max-w-[360px] truncate whitespace-nowrap" },
  { key: "amount", label: "จำนวนเงิน (บาท)", numeric: true, sortValue: (r) => r.amount, text: (r) => moneyFmt.format(r.amount) },
  { key: "docNo", label: "เลขที่เอกสาร", sortValue: (r) => r.docNo, text: (r) => r.docNo || "—" },
  { key: "recorder", label: "ผู้บันทึก", sortValue: (r) => r.recorder, text: (r) => r.recorder },
];

function StatCards({ items }: { items: { label: string; value: string; unit: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      {items.map((i) => (
        <Card key={i.label} className="gap-1 border-border/70 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{i.label}</p>
          <p className="text-2xl font-semibold tabular-nums text-foreground">
            {i.value}
            <span className="ml-1 text-sm font-normal text-muted-foreground">{i.unit}</span>
          </p>
        </Card>
      ))}
    </div>
  );
}

function UsagePage() {
  const [records, setRecords] = useState<UsageRecord[]>([]);
  const [sources, setSources] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [usageMode, setUsageMode] = useState<"summary" | "detail">("summary");
  const [expenseMode, setExpenseMode] = useState<"summary" | "detail">("summary");

  const scoped = useMemo(() => {
    const s = q.trim().toLowerCase();
    return records.filter((r) => {
      if (from && r.date < from) return false;
      if (to && r.date > to) return false;
      if (!s) return true;
      return (
        r.plate.toLowerCase().includes(s) ||
        r.branch.toLowerCase().includes(s) ||
        r.group.toLowerCase().includes(s)
      );
    });
  }, [records, q, from, to]);

  const usageRecords = useMemo(() => scoped.filter((r) => r.kind === "usage"), [scoped]);
  const expenseRecords = useMemo(() => scoped.filter((r) => r.kind === "expense"), [scoped]);
  const usageSummaries = useMemo(() => buildUsageSummaries(scoped), [scoped]);
  const expenseSummaries = useMemo(() => buildExpenseSummaries(scoped), [scoped]);

  const usageTable = useTableRows(usageSummaries, usageColumns, "distance");
  const usageDetailTable = useTableRows(usageRecords, usageDetailColumns, "date");
  const expenseTable = useTableRows(expenseSummaries, expenseColumns, "totalAmount");
  const expenseDetailTable = useTableRows(expenseRecords, expenseDetailColumns, "date");

  const usageStats = [
    { label: "จำนวนรถ", value: numberFmt.format(usageTable.visible.length), unit: "คัน" },
    {
      label: "ระยะทางรวม",
      value: numberFmt.format(usageTable.visible.reduce((s, v) => s + v.distance, 0)),
      unit: "กม.",
    },
    {
      label: "รายการบันทึก",
      value: numberFmt.format(usageTable.visible.reduce((s, v) => s + v.entries, 0)),
      unit: "รายการ",
    },
    {
      label: "วันที่ใช้งานจริง",
      value: numberFmt.format(usageTable.visible.reduce((s, v) => s + v.activeDays, 0)),
      unit: "วัน",
    },
    {
      label: "จำนวนเงินรวม",
      value: moneyFmt.format(usageTable.visible.reduce((s, v) => s + v.amount, 0)),
      unit: "บาท",
    },
    {
      label: "รายการผิดปกติ",
      value: numberFmt.format(usageTable.visible.reduce((s, v) => s + v.abnormal, 0)),
      unit: "รายการ",
    },
  ];

  const expenseStats = [
    { label: "จำนวนรถ", value: numberFmt.format(expenseTable.visible.length), unit: "คัน" },
    {
      label: "รายการค่าใช้จ่าย",
      value: numberFmt.format(expenseTable.visible.reduce((s, v) => s + v.items, 0)),
      unit: "รายการ",
    },
    {
      label: "ค่าน้ำมัน",
      value: moneyFmt.format(expenseTable.visible.reduce((s, v) => s + v.fuelAmount, 0)),
      unit: "บาท",
    },
    {
      label: "ค่าซ่อมแซม",
      value: moneyFmt.format(expenseTable.visible.reduce((s, v) => s + v.repairAmount, 0)),
      unit: "บาท",
    },
    {
      label: "รวมทั้งหมด",
      value: moneyFmt.format(expenseTable.visible.reduce((s, v) => s + v.totalAmount, 0)),
      unit: "บาท",
    },
  ];

  const expenseTypeBreakdown = useMemo(() => {
    const map = new Map<string, { count: number; amount: number }>();
    for (const r of expenseRecords) {
      const k = r.expenseType || "ไม่ระบุ";
      const cur = map.get(k) ?? { count: 0, amount: 0 };
      cur.count += 1;
      cur.amount += r.amount;
      map.set(k, cur);
    }
    return Array.from(map, ([type, v]) => ({ type, ...v, group: expenseGroupOf(type) })).sort(
      (a, b) => b.amount - a.amount,
    );
  }, [expenseRecords]);

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-[1400px] space-y-5 px-4 py-8">
        <header className="space-y-3">
          <AppNav />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                แยกข้อมูลตามคอลัมน์ “ประเภทข้อมูล” เป็น การใช้รถ ({numberFmt.format(usageRecords.length)}{" "}
                รายการ) และ ค่าใช้จ่าย ({numberFmt.format(expenseRecords.length)} รายการ)
              </p>
            </div>
            <Button onClick={() => exportUsageXlsx(usageTable.visible, expenseTable.visible, scoped)}>
              <FileSpreadsheet /> Excel ทั้งหมด
            </Button>
          </div>
        </header>

        <UsageUploadCard
          sources={sources}
          recordCount={records.length}
          onLoaded={(rs, names) => {
            setRecords((prev) => {
              const seen = new Set(
                prev.map((r) => `${r.plate}|${r.date}|${r.kind}|${r.detail}|${r.amount}|${r.endOdo}`),
              );
              const merged = [...prev];
              for (const r of rs) {
                const k = `${r.plate}|${r.date}|${r.kind}|${r.detail}|${r.amount}|${r.endOdo}`;
                if (seen.has(k)) continue;
                seen.add(k);
                merged.push(r);
              }
              return merged.sort((a, b) => a.date.localeCompare(b.date));
            });
            setSources((prev) => Array.from(new Set([...prev, ...names])));
          }}
          onReset={() => {
            setRecords([]);
            setSources([]);
          }}
        />

        <Card className="flex flex-wrap items-end gap-3 p-4">
          <div className="relative min-w-[240px] flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ค้นหาทะเบียนรถ / สาขา / กลุ่ม"
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-muted-foreground">ตั้งแต่</label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
            <label className="text-sm text-muted-foreground">ถึง</label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
          </div>
        </Card>

        <Tabs defaultValue="usage">
          <TabsList>
            <TabsTrigger value="usage">การใช้รถ</TabsTrigger>
            <TabsTrigger value="expense">ค่าใช้จ่าย</TabsTrigger>
          </TabsList>

          <TabsContent value="usage" className="space-y-4 pt-4">
            <StatCards items={usageStats} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1 rounded-lg border border-border/70 p-1">
                <Button
                  size="sm"
                  variant={usageMode === "summary" ? "default" : "ghost"}
                  onClick={() => setUsageMode("summary")}
                >
                  สรุปรายคัน
                </Button>
                <Button
                  size="sm"
                  variant={usageMode === "detail" ? "default" : "ghost"}
                  onClick={() => setUsageMode("detail")}
                >
                  รายการรายวัน
                </Button>
              </div>
              <Button variant="outline" size="sm" onClick={() => usageCsv(usageTable.visible)}>
                <Download /> CSV สรุปการใช้รถ
              </Button>
            </div>
            {usageMode === "summary" ? (
              <DataTable
                rows={usageTable.visible}
                columns={usageColumns}
                rowKey={(r) => r.plate}
                minWidth={1700}
                {...usageTable}
              />
            ) : (
              <>
                <DataTable
                  rows={usageDetailTable.visible.slice(0, DETAIL_LIMIT)}
                  columns={usageDetailColumns}
                  rowKey={(_, i) => String(i)}
                  minWidth={1500}
                  {...usageDetailTable}
                />
                <p className="text-sm text-muted-foreground">
                  แสดง {numberFmt.format(Math.min(DETAIL_LIMIT, usageDetailTable.visible.length))} จาก{" "}
                  {numberFmt.format(usageDetailTable.visible.length)} รายการ (ส่งออก Excel เพื่อดูทั้งหมด)
                </p>
              </>
            )}
          </TabsContent>

          <TabsContent value="expense" className="space-y-4 pt-4">
            <StatCards items={expenseStats} />
            <Card className="p-4">
              <p className="text-sm font-medium text-foreground">แยกตามประเภทค่าใช้จ่าย</p>
              <div className="mt-3 space-y-2">
                {expenseTypeBreakdown.length === 0 && (
                  <p className="text-sm text-muted-foreground">ยังไม่มีข้อมูลค่าใช้จ่าย</p>
                )}
                {expenseTypeBreakdown.map((t) => (
                  <div key={t.type} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <Badge variant={t.group === "fuel" ? "default" : "secondary"}>
                        {t.group === "fuel" ? "น้ำมัน" : t.group === "repair" ? "ซ่อมแซม" : "อื่นๆ"}
                      </Badge>
                      <span className="truncate">{t.type}</span>
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {numberFmt.format(t.count)} รายการ ·{" "}
                      <span className="font-medium text-foreground">{moneyFmt.format(t.amount)}</span> บาท
                    </span>
                  </div>
                ))}
              </div>
            </Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1 rounded-lg border border-border/70 p-1">
                <Button
                  size="sm"
                  variant={expenseMode === "summary" ? "default" : "ghost"}
                  onClick={() => setExpenseMode("summary")}
                >
                  สรุปรายคัน
                </Button>
                <Button
                  size="sm"
                  variant={expenseMode === "detail" ? "default" : "ghost"}
                  onClick={() => setExpenseMode("detail")}
                >
                  รายการค่าใช้จ่าย
                </Button>
              </div>
              <Button variant="outline" size="sm" onClick={() => expenseCsv(expenseTable.visible)}>
                <Download /> CSV สรุปค่าใช้จ่าย
              </Button>
            </div>
            {expenseMode === "summary" ? (
              <DataTable
                rows={expenseTable.visible}
                columns={expenseColumns}
                rowKey={(r) => r.plate}
                minWidth={1400}
                {...expenseTable}
              />
            ) : (
              <>
                <DataTable
                  rows={expenseDetailTable.visible.slice(0, DETAIL_LIMIT)}
                  columns={expenseDetailColumns}
                  rowKey={(_, i) => String(i)}
                  minWidth={1500}
                  {...expenseDetailTable}
                />
                <p className="text-sm text-muted-foreground">
                  แสดง {numberFmt.format(Math.min(DETAIL_LIMIT, expenseDetailTable.visible.length))} จาก{" "}
                  {numberFmt.format(expenseDetailTable.visible.length)} รายการ (ส่งออก Excel เพื่อดูทั้งหมด)
                </p>
              </>
            )}
          </TabsContent>
        </Tabs>
        <div className="pb-8" />
      </div>
    </main>
  );
}
