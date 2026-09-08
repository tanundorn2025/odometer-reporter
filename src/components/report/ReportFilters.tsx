import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export type Filters = {
  q: string;
  region: string;
  group: string;
  branch: string;
  type: string;
  expense: string;
  from: string;
  to: string;
};

export const ALL = "__all__";

function Picker({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder={`ทุก${label}`} />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          <SelectItem value={ALL}>{`ทุก${label}`}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

export function ReportFilters({
  filters,
  setFilters,
  options,
}: {
  filters: Filters;
  setFilters: (f: Filters) => void;
  options: { regions: string[]; groups: string[]; branches: string[]; types: string[]; expenses: string[] };
}) {
  const set = (patch: Partial<Filters>) => setFilters({ ...filters, ...patch });

  return (
    <div className="space-y-3 rounded-xl border border-border/70 bg-card p-4">
      <Input
        value={filters.q}
        onChange={(e) => set({ q: e.target.value })}
        placeholder="ค้นหาทะเบียนรถ หรือ สาขา"
        className="h-11"
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Picker label="ภาค" value={filters.region} options={options.regions} onChange={(v) => set({ region: v, group: ALL, branch: ALL })} />
        <Picker label="กลุ่ม" value={filters.group} options={options.groups} onChange={(v) => set({ group: v, branch: ALL })} />
        <Picker label="สาขา" value={filters.branch} options={options.branches} onChange={(v) => set({ branch: v })} />
        <Picker label="ประเภทรถ" value={filters.type} options={options.types} onChange={(v) => set({ type: v })} />
        <Picker label="ประเภทค่าใช้จ่าย" value={filters.expense} options={options.expenses} onChange={(v) => set({ expense: v })} />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">ตั้งแต่วันที่</span>
          <Input type="date" value={filters.from} onChange={(e) => set({ from: e.target.value })} className="w-44" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">ถึงวันที่</span>
          <Input type="date" value={filters.to} onChange={(e) => set({ to: e.target.value })} className="w-44" />
        </label>
        <Button
          variant="ghost"
          onClick={() =>
            setFilters({ q: "", region: ALL, group: ALL, branch: ALL, type: ALL, expense: ALL, from: "", to: "" })
          }
        >
          ล้างตัวกรอง
        </Button>
      </div>
    </div>
  );
}