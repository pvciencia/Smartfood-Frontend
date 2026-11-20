import { OrderLine, PaymentInfo } from "@/types"
import { printPaymentReceipt } from "../../tables/utils/print-ticket"
import { useAuth } from "@/app/auth/useAuth"

export async function printThermalReceipt(
  lines: OrderLine[],
  total: number,
  tableLabel: string,
  floorName: string,
  waiter: string,
  payment: PaymentInfo | undefined,
  closedAt: Date,
  customerName?: string,
  customerDni?: string
) {
  const user = useAuth.getState().user
  const cashierName = user
    ? `${user.firstName || ""}`.trim() || user.email || "Caja"
    : "Cajero"

  return printPaymentReceipt({
    tableLabel,
    customerName,
    customerDni,
    closedAt,
    totalAmount: total,
    waiterName: waiter || "Mozo",
    cashierName,
    payment: payment
      ? {
          method: payment.method,
          amount: total,
          receivedAmount: payment.received,
          changeAmount: payment.change,
          reference: payment.reference,
          securityCode: payment.securityCode,
        }
      : undefined,
    lines: lines.map((l) => ({
      productName: l.name,
      quantity: l.qty,
      unitPrice: l.price,
      subtotal: l.price * l.qty,
      notes: l.notes,
    })),
  })
}
