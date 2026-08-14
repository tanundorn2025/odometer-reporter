import { useRef, useState } from "react";
import { Upload, RotateCcw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { parseFuelWorkbook } from "@/lib/parse-workbook";
import type { FuelRecord } from "@/lib/vehicle-report";

type Props = {
  sourceName: string;
  recordCount: number;
  isCustom: boolean;
  onLoaded: (records: FuelRecord[], name: string) => void;
  onReset: () => void;
};

export function UploadCard({ sourceName, recordCount, isCustom, onLoaded, onReset }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  const handleFile = async (file?: File | null) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const { records, skipped } = await parseFuelWorkbook(file);
      onLoaded(records, file.name);
      setNote(
        `โหลด ${records.length.toLocaleString("th-TH")} รายการ` +
          (skipped ? ` (ข้ามแถวไม่สมบูรณ์ ${skipped} แถว)` : ""),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "อ่านไฟล์ไม่สำเร็จ");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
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
        void handleFile(e.dataTransfer.files?.[0]);
      }}
      className={`flex flex-wrap items-center justify-between gap-4 border-dashed p-4 transition-colors ${
        drag ? "border-primary bg-accent/40" : ""
      }`}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">อัพโหลดไฟล์ Excel ต้นฉบับ (.xlsx / .xls / .csv)</p>
        <p className="mt-1 truncate text-xs text-muted-foreground">
          ข้อมูลปัจจุบัน: {sourceName} · {recordCount.toLocaleString("th-TH")} รายการ · ลากไฟล์มาวางได้
        </p>
        {error ? <p className="mt-1 text-xs text-destructive">{error}</p> : null}
        {!error && note ? <p className="mt-1 text-xs text-muted-foreground">{note}</p> : null}
      </div>
      <div className="flex gap-2">
        {isCustom ? (
          <Button variant="ghost" onClick={onReset} disabled={busy}>
            <RotateCcw /> ใช้ข้อมูลเริ่มต้น
          </Button>
        ) : null}
        <Button variant="outline" onClick={() => inputRef.current?.click()} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <Upload />} เลือกไฟล์
        </Button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
    </Card>
  );
}
