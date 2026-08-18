import { useMemo, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowDownAZ, ArrowUpAZ, Filter, FilterX } from "lucide-react";

export function ColumnFilterMenu({
  label,
  values,
  selected,
  onApply,
  onSortAsc,
  onSortDesc,
  children,
}: {
  label: string;
  values: string[];
  selected: string[] | undefined;
  onApply: (v: string[] | undefined) => void;
  onSortAsc: () => void;
  onSortDesc: () => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [draft, setDraft] = useState<Set<string>>(new Set());

  const active = selected !== undefined;

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? values.filter((v) => v.toLowerCase().includes(s)) : values;
  }, [values, q]);

  const openChange = (o: boolean) => {
    if (o) {
      setQ("");
      setDraft(new Set(selected ?? values));
    }
    setOpen(o);
  };

  const toggle = (v: string) => {
    const next = new Set(draft);
    if (next.has(v)) next.delete(v);
    else next.add(v);
    setDraft(next);
  };

  const allShownChecked = shown.length > 0 && shown.every((v) => draft.has(v));

  return (
    <Popover open={open} onOpenChange={openChange}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="-mx-2 h-8 gap-1 px-2 font-medium">
          {children}
          {active ? (
            <Filter className="size-3.5 text-primary" />
          ) : (
            <Filter className="size-3.5 opacity-40" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-2">
        <div className="flex flex-col">
          <Button variant="ghost" size="sm" className="justify-start gap-2" onClick={() => { onSortAsc(); setOpen(false); }}>
            <ArrowUpAZ className="size-4" /> เรียงจากน้อยไปมาก
          </Button>
          <Button variant="ghost" size="sm" className="justify-start gap-2" onClick={() => { onSortDesc(); setOpen(false); }}>
            <ArrowDownAZ className="size-4" /> เรียงจากมากไปน้อย
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="justify-start gap-2"
            disabled={!active}
            onClick={() => { onApply(undefined); setOpen(false); }}
          >
            <FilterX className="size-4" /> ล้างตัวกรองจาก “{label}”
          </Button>
        </div>
        <div className="my-2 h-px bg-border" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหา" className="h-8" />
        <label className="mt-2 flex items-center gap-2 px-1 text-sm">
          <Checkbox
            checked={allShownChecked}
            onCheckedChange={(c) => {
              const next = new Set(draft);
              shown.forEach((v) => (c ? next.add(v) : next.delete(v)));
              setDraft(next);
            }}
          />
          (เลือกทั้งหมด)
        </label>
        <div className="mt-1 max-h-56 overflow-auto rounded-md border border-border/70 p-1">
          {shown.length === 0 && <p className="p-2 text-sm text-muted-foreground">ไม่พบข้อมูล</p>}
          {shown.map((v) => (
            <label key={v} className="flex items-center gap-2 rounded px-1 py-1 text-sm hover:bg-muted/60">
              <Checkbox checked={draft.has(v)} onCheckedChange={() => toggle(v)} />
              <span className="truncate">{v || "(ว่าง)"}</span>
            </label>
          ))}
        </div>
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
            ยกเลิก
          </Button>
          <Button
            size="sm"
            onClick={() => {
              const list = values.filter((v) => draft.has(v));
              onApply(list.length === values.length ? undefined : list);
              setOpen(false);
            }}
          >
            ตกลง
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}