import { Card } from "@/components/ui/card";
import { numberFmt, moneyFmt, type VehicleRow } from "@/lib/vehicle-report";

export function SummaryCards({ list }: { list: VehicleRow[] }) {
  const totalDistance = list.reduce((s, v) => s + Math.max(v.distance, 0), 0);
  const totalAmount = list.reduce((s, v) => s + v.totalAmount, 0);
  const expectedAmount = list.reduce((s, v) => s + v.expectedAmount, 0);
  const expectedDistance = list.reduce((s, v) => s + v.expectedDistance, 0);
  const sign = (n: number) => (n > 0 ? "+" : "");

  const items = [
    { label: "จำนวนรถ", value: numberFmt.format(list.length), unit: "คัน" },
    { label: "ระยะทางรวม", value: numberFmt.format(totalDistance), unit: "กม." },
    { label: "ค่าน้ำมันรวม", value: moneyFmt.format(totalAmount), unit: "บาท" },
    { label: "ค่าน้ำมันที่ควรเป็น", value: moneyFmt.format(expectedAmount), unit: "บาท" },
    {
      label: "ผลต่างค่าน้ำมัน",
      value: sign(totalAmount - expectedAmount) + moneyFmt.format(totalAmount - expectedAmount),
      unit: "บาท",
    },
    {
      label: "ผลต่างระยะทาง",
      value:
        sign(totalDistance - expectedDistance) + numberFmt.format(Math.round(totalDistance - expectedDistance)),
      unit: "กม.",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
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