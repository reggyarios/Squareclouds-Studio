"use client";

// Rincian payout per konten: preview sebelum dicatat (admin, form Catat
// pembayaran). Angka dari backend; di sini hanya format tampilan.
import { type PayoutItem, formatIDR, formatUsd } from "@/lib/portal";
import { TBody, TD, TFoot, TH, THead, TR, Table, TableEmpty } from "./Table";

type TableProps = {
  items: PayoutItem[];
  totalUsd: number;
  // Hanya payout bank/e-wallet; null = tanpa baris rupiah.
  totalIdr?: number | null;
  idrRate?: number | null;
};

export function PayoutItemsTable({ items, totalUsd, totalIdr = null, idrRate = null }: TableProps) {
  const totalUnits = items.reduce((sum, item) => sum + item.units, 0);
  return (
    <Table dense>
      <THead>
        <tr>
          <TH>Konten</TH>
          <TH numeric>Unit</TH>
          <TH numeric>USD</TH>
        </tr>
      </THead>
      <TBody>
        {items.length === 0 ? (
          <TableEmpty colSpan={3}>Rincian per konten tidak tersedia untuk payout ini.</TableEmpty>
        ) : (
          items.map((item) => (
            <TR key={item.content_id}>
              <TD className="font-medium">{item.name}</TD>
              <TD numeric>{item.units.toLocaleString("id-ID")}</TD>
              <TD numeric>{formatUsd(item.share_usd)}</TD>
            </TR>
          ))
        )}
      </TBody>
      <TFoot>
        <TR hover={false} className="font-black">
          <TD>Total</TD>
          <TD numeric>{items.length > 0 && totalUnits.toLocaleString("id-ID")}</TD>
          <TD numeric>{formatUsd(totalUsd)}</TD>
        </TR>
        {totalIdr !== null && (
          <TR hover={false} className="font-bold">
            <TD colSpan={2}>
              Total (IDR)
              {idrRate !== null && (
                <span className="text-xs font-normal text-ink-muted">
                  {" "}
                  · kurs {formatIDR(idrRate)}/$
                </span>
              )}
            </TD>
            <TD numeric>{formatIDR(totalIdr)}</TD>
          </TR>
        )}
      </TFoot>
    </Table>
  );
}
