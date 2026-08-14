import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { formatThaiDate, moneyFmt, numberFmt, type VehicleSummary } from "@/lib/vehicle-report";

export type SortKey = keyof Pick<
  VehicleSummary,
  "plate" | "type" | "region" | "group" | "branch" | "startDate" | "endDate" | "startOdo" | "endOdo" | "distance" | "fills" | "totalAmount"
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
];

export function VehicleTable({
  rows,
  sortKey,
  sortDir,
  onSort,
  onSelect,
}: {
  rows: VehicleSummary[];
  sortKey: SortKey;
  sortDir: "asc" | "desc";
  onSort: (k: SortKey) => void;
  onSelect: (v: VehicleSummary) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border/70 bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            {COLUMNS.map((c) => (
              <TableHead key={c.key} className={c.numeric ? "text-right" : undefined}>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onSort(c.key)}
                  className="-mx-2 h-8 gap-1 px-2 font-medium"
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
              <TableCell className="whitespace-nowrap font-mono font-medium">{v.plate}</TableCell>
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
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}