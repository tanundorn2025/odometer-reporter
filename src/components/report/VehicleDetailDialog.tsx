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
  moneyFmt,
  numberFmt,
  records,
  type VehicleSummary,
} from "@/lib/vehicle-report";

export function VehicleDetailDialog({
  vehicle,
  onClose,
}: {
  vehicle: VehicleSummary | null;
  onClose: () => void;
}) {
  const fills = vehicle ? fillsForPlate(records, vehicle.plate) : [];

  return (
    <Dialog open={!!vehicle} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-mono">{vehicle?.plate}</DialogTitle>
          <DialogDescription>
            {vehicle?.branch} · {vehicle?.type} {vehicle?.model}
          </DialogDescription>
        </DialogHeader>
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
              <TableRow key={i}>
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
      </DialogContent>
    </Dialog>
  );
}