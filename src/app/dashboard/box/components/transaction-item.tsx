"use client"

import React from "react"
import { Eye, Printer, Layers, FileText, User } from "lucide-react"
import { ClosedComanda, PaymentMethod } from "@/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { format } from "date-fns"
import { es } from "date-fns/locale"

interface TransactionItemProps {
  comanda: ClosedComanda
  onViewReceipt: (comanda: ClosedComanda) => void
  onReprint: (comanda: ClosedComanda) => void
}

const METHOD_CONFIG: Record<
  PaymentMethod,
  { label: string; variant: "success" | "indigo" | "secondary" | "purple" }
> = {
  efectivo: { label: "Efectivo", variant: "success" },
  yape: { label: "Yape", variant: "purple" },
  plin: { label: "Plin", variant: "indigo" },
}

export const TransactionItem: React.FC<TransactionItemProps> = ({
  comanda,
  onViewReceipt,
  onReprint,
}) => {
  const isMultiPayment = comanda.payments && comanda.payments.length > 1
  const method = (comanda.payment?.method || "efectivo").toLowerCase() as PaymentMethod
  const methodCfg = METHOD_CONFIG[method] || {
    label: method,
    variant: "secondary",
  }

  const dateObj =
    comanda.closedAt instanceof Date
      ? comanda.closedAt
      : new Date(comanda.closedAt)
  const timeFormatted = format(dateObj, "hh:mm a", { locale: es })
  const dateFormatted = format(dateObj, "dd/MM/yyyy", { locale: es })

  return (
    <div
      onClick={() => onViewReceipt(comanda)}
      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F39200]/5 dark:hover:bg-[#F39200]/10 transition-all cursor-pointer group"
    >
      <div className="flex items-center gap-3.5">
        {/* Table Badge Icon */}
        <div
          className={`min-w-12 h-12 px-2.5 rounded-2xl flex flex-col items-center justify-center shrink-0 border transition-colors ${
            comanda.isGrouped
              ? "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-300"
              : "bg-[#F8F5EE] dark:bg-zinc-800 border-[#E5DFD3] dark:border-zinc-700 group-hover:border-[#F39200]/60 dark:group-hover:border-[#F39200]/60"
          }`}
        >
          <span className="text-[8px] font-bold text-zinc-400 uppercase">
            {comanda.isGrouped ? "Mesas" : "Mesa"}
          </span>
          <span className="font-black text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
            {comanda.tableLabel}
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
              {comanda.floorName}
            </h4>
            {isMultiPayment ? (
              <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 text-[10px] py-0.5 font-extrabold">
                Dividido ({comanda.payments!.length}) 🔀
              </Badge>
            ) : (
              <Badge variant={methodCfg.variant} className="text-[10px] py-0.5 font-extrabold">
                {methodCfg.label}
              </Badge>
            )}
            {comanda.isGrouped && (
              <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 text-[10px] py-0 font-extrabold gap-1">
                <Layers className="w-3 h-3" />
                <span>Agrupada</span>
              </Badge>
            )}
          </div>

          <div className="text-xs text-zinc-500 font-medium flex items-center gap-2 flex-wrap">
            <span>
              Mozo: <span className="font-bold text-zinc-700 dark:text-zinc-300">{comanda.waiter}</span>
            </span>
            {(comanda.customerName || comanda.customer?.name) && (
              <>
                <span>•</span>
                <span className="flex items-center gap-1 font-semibold text-amber-800 dark:text-amber-300">
                  <User className="w-3 h-3 text-[#F39200]" />
                  {comanda.customerName || comanda.customer?.name}
                  {(comanda.customerDni || comanda.customer?.dni) ? ` (${comanda.customerDni || comanda.customer?.dni})` : ""}
                </span>
              </>
            )}
            <span>•</span>
            <span>{timeFormatted} {dateFormatted}</span>
          </div>

          {/* Dish lines summary */}
          <div className="text-[11px] text-zinc-400 font-normal truncate max-w-md">
            {comanda.lines.map((l) => `${l.qty}× ${l.name}`).join(" • ")}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-4 self-stretch sm:self-center pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-100 dark:border-zinc-800">
        <div className="text-left sm:text-right">
          <span className="font-black text-lg text-[#874800] dark:text-[#F39200] tracking-tight block">
            S/ {comanda.total.toFixed(2)}
          </span>
          {comanda.payment?.method === "efectivo" &&
            comanda.payment.received != null && (
              <span className="block text-[10px] text-zinc-400 font-medium">
                Vuelto: S/ {(comanda.payment.change ?? 0).toFixed(2)}
              </span>
            )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation()
              onViewReceipt(comanda)
            }}
            className="gap-1.5 text-xs py-1 h-9 rounded-xl font-bold cursor-pointer border-[#E5DFD3] dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Detalles</span>
          </Button>

          <Button
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              onReprint(comanda)
            }}
            className="bg-[#1A1A1A] hover:bg-black text-white gap-1.5 text-xs py-1 h-9 rounded-xl font-bold shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Reimprimir
          </Button>
        </div>
      </div>
    </div>
  )
}
