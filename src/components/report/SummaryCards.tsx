import { Card } from "@/components/ui/card";
import { numberFmt, moneyFmt, type VehicleSummary } from "@/lib/vehicle-report";

export function SummaryCards({ list }: { list: VehicleSummary[] }) {
  const totalDistance = list.reduce((s, v) => s + Math.max(v.distance, 0), 0);
  const totalAmount = list.reduce((s, v) => s + v.totalAmount, 0);
  const avg = list.length ? Math.round(totalDistance / list.length) : 0;

  const items = [
    { label: "จำนวนรถ", value: numberFmt.format(list.length), unit: "คัน" },
    { label: "ระยะทางรวม", value: numberFmt.format(totalDistance), unit: "กม." },
    { label: "ค่าน้ำมันรวม", value: moneyFmt.format(totalAmount), unit: "บาท" },
    { label: "เฉลี่ยต่อคัน", value: numberFmt.format(avg), unit: "กม." },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((i) => (
        <Card key={i.label} className="gap-1 border-border/70 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{i.label}</p>
          <p className="text-2xl font-semibold tabular-nums text-foreground">
            {i.value}
            <span className="ml-1 text-sm font-normal text-muted-foreground">{i.unit}</span>
          </p>
        </Card>
      ))}
    </div>
  );
}