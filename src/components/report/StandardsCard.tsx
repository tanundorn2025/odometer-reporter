import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Standards } from "@/lib/vehicle-report";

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
          <Input
            type="number"
            min={0}
            step="0.01"
            value={standards.pricePerLiter}
            onChange={(e) => setStandards({ ...standards, pricePerLiter: Number(e.target.value) })}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">อัตราสิ้นเปลือง (กม./ลิตร)</span>
          <Input
            type="number"
            min={0}
            step="0.1"
            value={standards.kmPerLiter}
            onChange={(e) => setStandards({ ...standards, kmPerLiter: Number(e.target.value) })}
          />
        </label>
      </div>
    </Card>
  );
}
