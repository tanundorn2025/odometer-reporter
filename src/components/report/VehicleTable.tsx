import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { formatThaiDate, moneyFmt, numberFmt, type VehicleRow } from "@/lib/vehicle-report";
import { ColumnFilterMenu } from "./ColumnFilterMenu";

export type SortKey = keyof Pick<
  VehicleRow,
  | "plate" | "type" | "region" | "group" | "branch" | "startDate" | "endDate" | "startOdo" | "endOdo"
  | "distance" | "fills" | "totalAmount" | "expectedAmount" | "amountDiff" | "expectedDistance" | "distanceDiff"
>;

const COLUMNS: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: "plate", label: "ทะเบียนรถ" },
  { key: "type", label: "ประเภท/รุ่น" },
  { key: "region", label: "ภาค" },
  { key: "group", label: "กลุ่ม" },
  { key: "branch", label: "สาขา" },
  { key: "startDate", label: "วันเริ่ม" },
  { key: "endDate", label: "วันจบ" },
  { key: "startOdo", label: "ไมล์เริ่ม", numeric: true },
  { key: "endOdo", label: "ไมล์จบ", numeric: true },
  { key: "distance", label: "ระยะทาง (กม.)", numeric: true },
  { key: "fills", label: "ครั้งเติม", numeric: true },
  { key: "totalAmount", label: "ค่าน้ำมัน (บาท)", numeric: true },
  { key: "expectedAmount", label: "ค่าน้ำมันที่ควรเป็น (บาท)", numeric: true },
  { key: "amountDiff", label: "ผลต่างค่าน้ำมัน (บาท)", numeric: true },
  { key: "expectedDistance", label: "ระยะทางที่ควรเป็น (กม.)", numeric: true },
  { key: "distanceDiff", label: "ผลต่างระยะทาง (กม.)", numeric: true },
];

const diffClass = (n: number) =>
  n > 0.5 ? "text-destructive" : n < -0.5 ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground";

const signed = (n: number, fmt: Intl.NumberFormat) => `${n > 0 ? "+" : ""}${fmt.format(n)}`;

export type ColumnFilters = Partial<Record<SortKey, string[]>>;

export const COLUMN_KEYS: SortKey[] = COLUMNS.map((c) => c.key);

/** ค่าที่ใช้เทียบในตัวกรองแบบ Excel (ตรงกับที่แสดงในตาราง) */
export function columnValue(v: VehicleRow, key: SortKey): string {
  if (key === "startDate" || key === "endDate") return formatThaiDate(v[key]);
  if (key === "expectedDistance" || key === "distanceDiff") return String(Math.round(v[key]));
  if (key === "expectedAmount" || key === "amountDiff" || key === "totalAmount")
    return v[key].toFixed(2);
  return String(v[key]);
}

export function VehicleTable({
  rows,
  sortKey,
  sortDir,
  onSort,
  onSelect,
  filterOptions,
  columnFilters,
  onColumnFilter,
}: {
  rows: VehicleRow[];
  sortKey: SortKey;
  sortDir: "asc" | "desc";
  onSort: (k: SortKey, dir?: "asc" | "desc") => void;
  onSelect: (v: VehicleRow) => void;
  filterOptions: Partial<Record<SortKey, string[]>>;
  columnFilters: ColumnFilters;
  onColumnFilter: (k: SortKey, values: string[] | undefined) => void;
}) {
  return (
    <div className="relative max-h-[70vh] overflow-auto rounded-xl border border-border/70 bg-card">
      <table className="w-full min-w-[1600px] caption-bottom text-sm">
        <TableHeader>
          <TableRow className="bg-muted/50">
            {COLUMNS.map((c, i) => (
              <TableHead
                key={c.key}
                className={`sticky top-0 z-20 bg-muted ${c.numeric ? "text-right" : ""} ${
                  i === 0 ? "left-0 z-30 shadow-[1px_0_0_0_hsl(var(--border))]" : ""
                }`}
              >
                <div className={`flex items-center gap-0.5 ${c.numeric ? "justify-end" : ""}`}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onSort(c.key)}
                    className="-mx-1 h-8 gap-1 px-1 font-medium"
                  >
                    {c.label}
                    {sortKey !== c.key ? (
                      <ChevronsUpDown className="size-3.5 opacity-40" />
                    ) : sortDir === "asc" ? (
                      <ArrowUp className="size-3.5" />
                    ) : (
                      <ArrowDown className="size-3.5" />
                    )}
                  </Button>
                  <ColumnFilterMenu
                    label={c.label}
                    values={filterOptions[c.key] ?? []}
                    selected={columnFilters[c.key]}
                    onApply={(v) => onColumnFilter(c.key, v)}
                    onSortAsc={() => onSort(c.key, "asc")}
                    onSortDesc={() => onSort(c.key, "desc")}
                  >
                    <span className="sr-only">ตัวกรอง {c.label}</span>
                  </ColumnFilterMenu>
                </div>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={COLUMNS.length} className="py-12 text-center text-muted-foreground">
                ไม่พบข้อมูลตามเงื่อนไขที่เลือก
              </TableCell>
            </TableRow>
          )}
          {rows.map((v) => (
            <TableRow key={v.plate} onClick={() => onSelect(v)} className="cursor-pointer">
              <TableCell className="sticky left-0 z-10 bg-card whitespace-nowrap font-mono font-medium shadow-[1px_0_0_0_hsl(var(--border))]">
                {v.plate}
              </TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">
                {v.type} · {v.model}
              </TableCell>
              <TableCell className="whitespace-nowrap">{v.region}</TableCell>
              <TableCell className="whitespace-nowrap">{v.group}</TableCell>
              <TableCell className="whitespace-nowrap">{v.branch}</TableCell>
              <TableCell className="whitespace-nowrap">{formatThaiDate(v.startDate)}</TableCell>
              <TableCell className="whitespace-nowrap">{formatThaiDate(v.endDate)}</TableCell>
              <TableCell className="text-right tabular-nums">{numberFmt.format(v.startOdo)}</TableCell>
              <TableCell className="text-right tabular-nums">{numberFmt.format(v.endOdo)}</TableCell>
              <TableCell className="text-right">
                <span className="font-semibold tabular-nums">{numberFmt.format(v.distance)}</span>
                {v.status === "insufficient" && (
                  <Badge variant="secondary" className="ml-2">ข้อมูลไม่พอ</Badge>
                )}
                {v.status === "abnormal" && (
                  <Badge variant="destructive" className="ml-2">ผิดปกติ</Badge>
                )}
              </TableCell>
              <TableCell className="text-right tabular-nums">{v.fills}</TableCell>
              <TableCell className="text-right tabular-nums">{moneyFmt.format(v.totalAmount)}</TableCell>
              <TableCell
                className="text-right tabular-nums text-muted-foreground"
                title={`ใช้ค่า ${moneyFmt.format(v.usedPricePerLiter)} บาท/ลิตร · ${v.usedKmPerLiter.toFixed(2)} กม./ลิตร`}
              >
                {moneyFmt.format(v.expectedAmount)}
              </TableCell>
              <TableCell className={`text-right tabular-nums font-medium ${diffClass(v.amountDiff)}`}>
                {signed(v.amountDiff, moneyFmt)}
              </TableCell>
              <TableCell
                className="text-right tabular-nums text-muted-foreground"
                title={`ใช้ค่า ${moneyFmt.format(v.usedPricePerLiter)} บาท/ลิตร · ${v.usedKmPerLiter.toFixed(2)} กม./ลิตร`}
              >
                {numberFmt.format(Math.round(v.expectedDistance))}
              </TableCell>
              <TableCell className={`text-right tabular-nums font-medium ${diffClass(-v.distanceDiff)}`}>
                {signed(Math.round(v.distanceDiff), numberFmt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </table>
    </div>
  );
}