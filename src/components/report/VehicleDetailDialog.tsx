import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  fillsForPlate,
  formatThaiDate,
  formatThaiMonth,
  monthlyForPlate,
  moneyFmt,
  numberFmt,
  type FuelRecord,
  type VehicleSummary,
} from "@/lib/vehicle-report";

export function VehicleDetailDialog({
  vehicle,
  records,
  onClose,
}: {
  vehicle: VehicleSummary | null;
  records: FuelRecord[];
  onClose: () => void;
}) {
  const fills = vehicle ? fillsForPlate(records, vehicle.plate) : [];
  const months = vehicle ? monthlyForPlate(records, vehicle.plate) : [];

  return (
    <Dialog open={!!vehicle} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-mono">{vehicle?.plate}</DialogTitle>
          <DialogDescription>
            {vehicle?.branch} · {vehicle?.type} {vehicle?.model}
          </DialogDescription>
        </DialogHeader>
        {months.length > 1 ? (
          <div className="rounded-lg border border-border/70">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>เดือน</TableHead>
                  <TableHead className="text-right">ไมล์ตั้งต้น</TableHead>
                  <TableHead className="text-right">ไมล์จบเดือน</TableHead>
                  <TableHead className="text-right">ระยะทาง (กม.)</TableHead>
                  <TableHead className="text-right">ค่าน้ำมัน</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {months.map((m) => (
                  <TableRow key={m.month}>
                    <TableCell className="whitespace-nowrap">{formatThaiMonth(m.month)}</TableCell>
                    <TableCell className="text-right tabular-nums">{numberFmt.format(m.startOdo)}</TableCell>
                    <TableCell className="text-right tabular-nums">{numberFmt.format(m.endOdo)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {numberFmt.format(m.distance)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{moneyFmt.format(m.amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : null}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>วันที่ใช้งาน</TableHead>
              <TableHead className="text-right">เลขไมล์</TableHead>
              <TableHead className="text-right">ส่วนต่าง (กม.)</TableHead>
              <TableHead className="text-right">จำนวนเงิน</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fills.map((f, i) => (
              <TableRow key={i} className={f.excluded ? "text-muted-foreground line-through" : undefined}>
                <TableCell>{formatThaiDate(f.date)}</TableCell>
                <TableCell className="text-right tabular-nums">{numberFmt.format(f.odo)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {f.diff === null ? "—" : numberFmt.format(f.diff)}
                </TableCell>
                <TableCell className="text-right tabular-nums">{moneyFmt.format(f.amount)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-xs text-muted-foreground">
          * การเติมครั้งสุดท้าย (ขีดฆ่า) ไม่ถูกนำมาคำนวณ เพราะน้ำมันถูกใช้ข้ามไปช่วงถัดไป
        </p>

      </DialogContent>
    </Dialog>
  );
}