import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import type { Standards } from "@/lib/vehicle-report";

function NumberInput({
  value,
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "value" | "onChange"> & {
  value: number;
  onChange: (n: number) => void;
}) {
  const [raw, setRaw] = useState(String(value));

  useEffect(() => {
    // Keep raw in sync when value changes from outside (e.g. reset)
    if (document.activeElement !== document.getElementById(props.id ?? "")) {
      setRaw(value === 0 ? "" : String(value));
    }
  }, [value, props.id]);

  return (
    <Input
      {...props}
      type="number"
      value={raw}
      onChange={(e) => {
        const v = e.target.value;
        setRaw(v);
        const n = v === "" ? 0 : Number(v);
        if (!Number.isNaN(n)) onChange(n);
      }}
      onBlur={() => setRaw(value === 0 ? "" : String(value))}
    />
  );
}

export function StandardsCard({
  standards,
  setStandards,
}: {
  standards: Standards;
  setStandards: (s: Standards) => void;
}) {
  return (
    <Card className="gap-3 border-border/70 p-4">
      <div>
        <p className="text-sm font-medium text-foreground">ค่าที่กำหนด (ใช้กับรถทุกคัน)</p>
        <p className="mt-1 text-xs text-muted-foreground">
          ใช้คำนวณ “ค่าน้ำมันที่ควรจะเป็น” จากระยะทางจริง และ “ระยะทางที่ควรจะเป็น” จากค่าน้ำมันจริง
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">ราคาน้ำมันต่อลิตร (บาท)</span>
          <NumberInput
            id="price-per-liter"
            min={0}
            step="0.01"
            value={standards.pricePerLiter}
            onChange={(pricePerLiter) => setStandards({ ...standards, pricePerLiter })}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">อัตราสิ้นเปลือง (กม./ลิตร)</span>
          <NumberInput
            id="km-per-liter"
            min={0}
            step="0.1"
            value={standards.kmPerLiter}
            onChange={(kmPerLiter) => setStandards({ ...standards, kmPerLiter })}
          />
        </label>
      </div>
    </Card>
  );
}
