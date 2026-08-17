import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, FileSpreadsheet } from "lucide-react";
import { SummaryCards } from "@/components/report/SummaryCards";
import { ReportFilters, ALL, type Filters } from "@/components/report/ReportFilters";
import { VehicleTable, type SortKey } from "@/components/report/VehicleTable";
import { VehicleDetailDialog } from "@/components/report/VehicleDetailDialog";
import {
  buildSummaries,
  records as defaultRecords,
  withStandards,
  DEFAULT_STANDARDS,
  type FuelRecord,
  type Standards,
  type VehicleRow,
} from "@/lib/vehicle-report";
import { UploadCard } from "@/components/report/UploadCard";
import { StandardsCard } from "@/components/report/StandardsCard";
import { exportCsv, exportXlsx } from "@/lib/export-report";

const title = "รายงานระยะทางวิ่งรถ ก.ค. 2569";
const description =
  "สรุประยะทางวิ่งของรถแต่ละคันจากเลขไมล์และวันที่ใช้งาน ค้นหา กรองตามสาขา/ทะเบียนรถ และส่งออกเป็น Excel หรือ CSV";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
    ],
  }),
  component: Index,
});

const PAGE_SIZE = 25;

function Index() {
  const [filters, setFilters] = useState<Filters>({
    q: "",
    region: ALL,
    group: ALL,
    branch: ALL,
    type: ALL,
    from: "",
    to: "",
  });
  const [sortKey, setSortKey] = useState<SortKey>("distance");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<VehicleRow | null>(null);
  const [records, setRecords] = useState<FuelRecord[]>(defaultRecords);
  const [standards, setStandards] = useState<Standards>(DEFAULT_STANDARDS);
  const [sources, setSources] = useState<string[]>(["ค่าน้ำมัน_ก.ค..xlsx (ตัวอย่าง)"]);
  const isCustom = records !== defaultRecords;

  const resetFilters = () =>
    setFilters({ q: "", region: ALL, group: ALL, branch: ALL, type: ALL, from: "", to: "" });

  const filteredRecords = useMemo(
    () =>
      records.filter((r) => {
        if (filters.region !== ALL && r.region !== filters.region) return false;
        if (filters.group !== ALL && r.group !== filters.group) return false;
        if (filters.branch !== ALL && r.branch !== filters.branch) return false;
        if (filters.type !== ALL && r.type !== filters.type) return false;
        if (filters.from && r.date < filters.from) return false;
        if (filters.to && r.date > filters.to) return false;
        return true;
      }),
    [filters, records],
  );

  const options = useMemo(() => {
    const uniq = (fn: (r: (typeof records)[number]) => string, src = records) =>
      Array.from(new Set(src.map(fn))).sort((a, b) => a.localeCompare(b, "th"));
    const inRegion =
      filters.region === ALL ? records : records.filter((r) => r.region === filters.region);
    const inGroup = filters.group === ALL ? inRegion : inRegion.filter((r) => r.group === filters.group);
    return {
      regions: uniq((r) => r.region),
      groups: uniq((r) => r.group, inRegion),
      branches: uniq((r) => r.branch, inGroup),
      types: uniq((r) => r.type),
    };
  }, [filters.region, filters.group, records]);

  const rows = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    const list = withStandards(buildSummaries(filteredRecords), standards).filter(
      (v) =>
        !q ||
        v.plate.toLowerCase().includes(q) ||
        v.branch.toLowerCase().includes(q) ||
        v.group.toLowerCase().includes(q),
    );
    const dir = sortDir === "asc" ? 1 : -1;
    return list.sort((a, b) => {
      const x = a[sortKey];
      const y = b[sortKey];
      if (typeof x === "number" && typeof y === "number") return (x - y) * dir;
      return String(x).localeCompare(String(y), "th") * dir;
    });
  }, [filteredRecords, filters.q, sortKey, sortDir, standards]);

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pageCount - 1);
  const pageRows = rows.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  const onSort = (k: SortKey) => {
    if (k === sortKey) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortKey(k);
      setSortDir(typeof rows[0]?.[k] === "number" ? "desc" : "asc");
    }
    setPage(0);
  };

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-[1400px] space-y-5 px-4 py-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              คำนวณระยะทางจากเลขไมล์ครั้งแรกถึงครั้งสุดท้ายของแต่ละทะเบียนรถ
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => exportCsv(rows)}>
              <Download /> CSV
            </Button>
            <Button onClick={() => exportXlsx(rows, filteredRecords)}>
              <FileSpreadsheet /> Excel
            </Button>
          </div>
        </header>

        <UploadCard
          sources={sources}
          recordCount={records.length}
          isCustom={isCustom}
          onLoaded={(rs, names) => {
            setRecords((prev) => {
              const base = prev === defaultRecords ? [] : prev;
              const seen = new Set(base.map((r) => `${r.plate}|${r.date}|${r.odo}|${r.amount}`));
              const merged = [...base];
              for (const r of rs) {
                const k = `${r.plate}|${r.date}|${r.odo}|${r.amount}`;
                if (seen.has(k)) continue;
                seen.add(k);
                merged.push(r);
              }
              return merged.sort((a, b) => a.date.localeCompare(b.date));
            });
            setSources((prev) => Array.from(new Set([...(isCustom ? prev : []), ...names])));
            resetFilters();
            setPage(0);
          }}
          onReset={() => {
            setRecords(defaultRecords);
            setSources(["ค่าน้ำมัน_ก.ค..xlsx (ตัวอย่าง)"]);
            resetFilters();
            setPage(0);
          }}
        />

        <StandardsCard standards={standards} setStandards={setStandards} />

        <SummaryCards list={rows} />

        <ReportFilters
          filters={filters}
          setFilters={(f) => {
            setFilters(f);
            setPage(0);
          }}
          options={options}
        />

        <VehicleTable
          rows={pageRows}
          sortKey={sortKey}
          sortDir={sortDir}
          onSort={onSort}
          onSelect={setSelected}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pb-8">
          <p className="text-sm text-muted-foreground">
            แสดง {rows.length === 0 ? 0 : current * PAGE_SIZE + 1}–
            {Math.min(rows.length, (current + 1) * PAGE_SIZE)} จาก {rows.length} คัน
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
              ก่อนหน้า
            </Button>
            <span className="text-sm text-muted-foreground">
              หน้า {current + 1} / {pageCount}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={current >= pageCount - 1}
              onClick={() => setPage(current + 1)}
            >
              ถัดไป
            </Button>
          </div>
        </div>
      </div>

      <VehicleDetailDialog vehicle={selected} records={records} onClose={() => setSelected(null)} />
    </main>
  );
}
