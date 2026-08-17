import { useRef, useState } from "react";
import { Upload, RotateCcw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { parseFuelWorkbook } from "@/lib/parse-workbook";
import type { FuelRecord } from "@/lib/vehicle-report";

type Props = {
  sources: string[];
  recordCount: number;
  isCustom: boolean;
  onLoaded: (records: FuelRecord[], names: string[]) => void;
  onReset: () => void;
};

export function UploadCard({ sources, recordCount, isCustom, onLoaded, onReset }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  const handleFiles = async (files?: FileList | null) => {
    const list = files ? Array.from(files) : [];
    if (list.length === 0) return;
    setBusy(true);
    setError(null);
    setNote(null);
    const all: FuelRecord[] = [];
    const names: string[] = [];
    const errors: string[] = [];
    let skipped = 0;
    for (const file of list) {
      try {
        const res = await parseFuelWorkbook(file);
        all.push(...res.records);
        skipped += res.skipped;
        names.push(file.name);
      } catch (e) {
        errors.push(`${file.name}: ${e instanceof Error ? e.message : "อ่านไฟล์ไม่สำเร็จ"}`);
      }
    }
    if (all.length > 0) {
      onLoaded(all, names);
      setNote(
        `เพิ่ม ${all.length.toLocaleString("th-TH")} รายการ จาก ${names.length} ไฟล์` +
          (skipped ? ` (ข้ามแถวไม่สมบูรณ์ ${skipped} แถว)` : ""),
      );
    }
    if (errors.length) setError(errors.join(" · "));
    setBusy(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <Card
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        void handleFiles(e.dataTransfer.files);
      }}
      className={`flex flex-wrap items-center justify-between gap-4 border-dashed p-4 transition-colors ${
        drag ? "border-primary bg-accent/40" : ""
      }`}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">
          อัพโหลดไฟล์ Excel ได้หลายเดือน (.xlsx / .xls / .csv) ระบบจะนำข้อมูลมาต่อกันอัตโนมัติ
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          รวมทั้งหมด {recordCount.toLocaleString("th-TH")} รายการ · เลือกได้หลายไฟล์พร้อมกัน หรือลากมาวาง
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {sources.map((s) => (
            <Badge key={s} variant="secondary" className="max-w-[260px] truncate font-normal">
              {s}
            </Badge>
          ))}
        </div>
        {error ? <p className="mt-1 text-xs text-destructive">{error}</p> : null}
        {note ? <p className="mt-1 text-xs text-muted-foreground">{note}</p> : null}
      </div>
      <div className="flex gap-2">
        {isCustom ? (
          <Button variant="ghost" onClick={onReset} disabled={busy}>
            <RotateCcw /> ล้าง / ใช้ข้อมูลเริ่มต้น
          </Button>
        ) : null}
        <Button variant="outline" onClick={() => inputRef.current?.click()} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <Upload />} เลือกไฟล์
        </Button>
      </div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />
    </Card>
  );
}