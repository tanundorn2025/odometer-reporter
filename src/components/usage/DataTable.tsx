import { useMemo, useState, type ReactNode } from "react";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { ColumnFilterMenu } from "@/components/report/ColumnFilterMenu";

export type Column<T> = {
  key: string;
  label: string;
  numeric?: boolean;
  /** ค่าที่ใช้เรียงลำดับ */
  sortValue: (row: T) => string | number;
  /** ข้อความที่ใช้กรอง/แสดงผล */
  text: (row: T) => string;
  render?: (row: T) => ReactNode;
  className?: string;
};

export function useTableRows<T>(rows: T[], columns: Column<T>[], defaultSort: string) {
  const [sortKey, setSortKey] = useState(defaultSort);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [filters, setFilters] = useState<Record<string, string[] | undefined>>({});

  const passes = (r: T, skip?: string) =>
    columns.every((c) => {
      if (c.key === skip) return true;
      const sel = filters[c.key];
      return !sel || sel.includes(c.text(r));
    });

  const filterOptions = useMemo(() => {
    const out: Record<string, string[]> = {};
    for (const c of columns) {
      out[c.key] = Array.from(new Set(rows.filter((r) => passes(r, c.key)).map((r) => c.text(r)))).sort(
        (a, b) => a.localeCompare(b, "th", { numeric: true }),
      );
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, columns, filters]);

  const visible = useMemo(() => {
    const col = columns.find((c) => c.key === sortKey) ?? columns[0]!;
    const dir = sortDir === "asc" ? 1 : -1;
    return rows
      .filter((r) => passes(r))
      .sort((a, b) => {
        const x = col.sortValue(a);
        const y = col.sortValue(b);
        if (typeof x === "number" && typeof y === "number") return (x - y) * dir;
        return String(x).localeCompare(String(y), "th", { numeric: true }) * dir;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, columns, filters, sortKey, sortDir]);

  const onSort = (k: string, dir?: "asc" | "desc") => {
    if (dir) {
      setSortKey(k);
      setSortDir(dir);
    } else if (k === sortKey) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortKey(k);
      setSortDir("desc");
    }
  };

  const onColumnFilter = (k: string, v: string[] | undefined) =>
    setFilters((prev) => {
      const next = { ...prev };
      if (v === undefined) delete next[k];
      else next[k] = v;
      return next;
    });

  return { visible, sortKey, sortDir, onSort, filters, filterOptions, onColumnFilter };
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  minWidth = 1200,
  sortKey,
  sortDir,
  onSort,
  filters,
  filterOptions,
  onColumnFilter,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T, i: number) => string;
  minWidth?: number;
  sortKey: string;
  sortDir: "asc" | "desc";
  onSort: (k: string, dir?: "asc" | "desc") => void;
  filters: Record<string, string[] | undefined>;
  filterOptions: Record<string, string[]>;
  onColumnFilter: (k: string, v: string[] | undefined) => void;
}) {
  return (
    <div className="relative max-h-[70vh] overflow-auto rounded-xl border border-border/70 bg-card">
      <table className="w-full caption-bottom text-sm" style={{ minWidth }}>
        <TableHeader>
          <TableRow className="bg-muted/50">
            {columns.map((c, i) => (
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
                    className="-mx-1 h-8 gap-1 whitespace-nowrap px-1 font-medium"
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
                    selected={filters[c.key]}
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
              <TableCell colSpan={columns.length} className="py-12 text-center text-muted-foreground">
                ไม่พบข้อมูลตามเงื่อนไขที่เลือก
              </TableCell>
            </TableRow>
          )}
          {rows.map((r, i) => (
            <TableRow key={rowKey(r, i)}>
              {columns.map((c, ci) => (
                <TableCell
                  key={c.key}
                  className={`${c.numeric ? "text-right tabular-nums" : "whitespace-nowrap"} ${
                    ci === 0
                      ? "sticky left-0 z-10 bg-card font-mono font-medium shadow-[1px_0_0_0_hsl(var(--border))]"
                      : ""
                  } ${c.className ?? ""}`}
                >
                  {c.render ? c.render(r) : c.text(r)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </table>
    </div>
  );
}