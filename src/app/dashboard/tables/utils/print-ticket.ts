import { Round } from "@/types/table"
import { toast } from "sonner"
import {
  buildComandaHtml,
  buildTicketHtml,
  printHtmlViaIframe,
  ThermalComandaData,
  ThermalTicketData,
} from "./thermal-print-engine"

/**
 * Prints a kitchen order comanda natively from the browser
 */
export async function printComandaTicket(
  round: Round,
  roundNumber: number,
  tableLabel: string,
  waiter: string
): Promise<boolean> {
  const data: ThermalComandaData = {
    tableLabel,
    roundNumber,
    comandaNum: round.comandaNum || 1000 + roundNumber,
    waiter: waiter || "Mozo",
    sentAt: round.sentAt ? new Date(round.sentAt) : new Date(),
    lines: round.lines.map((l) => ({
      qty: l.qty,
      name: l.name,
      dishEntry: l.dishEntry,
      dishMain: l.dishMain,
      notes: l.notes,
    })),
  }

  const toastId = toast.loading("Preparando comanda para imprimir...", {
    icon: "🖨️",
  })

  try {
    const html = buildComandaHtml(data)
    const printed = await printHtmlViaIframe(html)

    if (printed) {
      toast.success(`Comanda #${data.comandaNum} lista para imprimir`, {
        id: toastId,
        icon: "✅",
      })
      return true
    } else {
      toast.error("No se pudo abrir el diálogo de impresión.", {
        id: toastId,
      })
      return false
    }
  } catch (error: any) {
    console.error("Error imprimiendo comanda:", error)
    toast.error("Error al generar la comanda para impresión.", {
      id: toastId,
    })
    return false
  }
}

/**
 * Prints a sales receipt / payment ticket natively from the browser
 */
export async function printPaymentReceipt(item: {
  tableLabel: string
  customerName?: string
  customerDni?: string
  receiptType?: "BOLETA" | "FACTURA" | "NOTA"
  closedAt: string | Date
  totalAmount: number
  waiterName: string
  cashierName: string
  payment?: {
    method: string
    amount: number
    receivedAmount?: number
    changeAmount?: number
    reference?: string
    securityCode?: string
    operationDate?: string
  }
  payments?: {
    method: string
    amount: number
    receivedAmount?: number
    changeAmount?: number
    reference?: string
    securityCode?: string
    operationDate?: string
  }[]
  lines: {
    productName: string
    quantity: number
    unitPrice: number
    subtotal: number
    notes?: string
  }[]
}): Promise<boolean> {
  const data: ThermalTicketData = {
    tableLabel: item.tableLabel,
    customerName: item.customerName,
    customerDni: item.customerDni,
    receiptType: item.receiptType,
    closedAt: item.closedAt,
    totalAmount: item.totalAmount,
    waiterName: item.waiterName || "Mozo",
    cashierName: item.cashierName || "Cajero",
    payment: item.payment,
    payments: item.payments,
    lines: item.lines.map((l) => ({
      productName: l.productName,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
      subtotal: l.subtotal,
      notes: l.notes,
    })),
  }

  const toastId = toast.loading("Preparando comprobante...", {
    icon: "🖨️",
  })

  try {
    const html = buildTicketHtml(data)
    const printed = await printHtmlViaIframe(html)

    if (printed) {
      toast.success(`Comprobante de Mesa ${item.tableLabel} generado`, {
        id: toastId,
        icon: "✅",
      })
      return true
    } else {
      toast.error("No se pudo abrir el diálogo de impresión.", {
        id: toastId,
      })
      return false
    }
  } catch (error: any) {
    console.error("Error imprimiendo comprobante:", error)
    toast.error("Error al generar el comprobante para impresión.", {
      id: toastId,
    })
    return false
  }
}
