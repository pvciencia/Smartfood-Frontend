"use client"

import React from "react"
import { ClosedComanda } from "@/types"
import { Dialog, DialogHeader } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"
import { es } from "date-fns/locale"

interface ReceiptViewDialogProps {
  comanda: ClosedComanda | null
  isOpen: boolean
  onClose: () => void
}

export const ReceiptViewDialog: React.FC<ReceiptViewDialogProps> = ({
  comanda,
  isOpen,
  onClose,
}) => {
  if (!comanda) return null
  const isMultiPayment = comanda.payments && comanda.payments.length > 1
  const p = comanda.payment

  const dateObj =
    comanda.closedAt instanceof Date
      ? comanda.closedAt
      : new Date(comanda.closedAt)
  const timeFormatted = format(dateObj, "hh:mm a", { locale: es })
  const dateFormatted = format(dateObj, "dd/MM/yyyy", { locale: es })

  return (
    <Dialog isOpen={isOpen} onClose={onClose} className="max-w-sm">
      <DialogHeader
        title="Comprobante Digital"
        description={`Mesa ${comanda.tableLabel} • ${isMultiPayment ? "PAGO DIVIDIDO" : (p?.method || "EFECTIVO").toUpperCase()}`}
        onClose={onClose}
      />

      <div className="p-5 space-y-4">
        <div className="space-y-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 text-xs">
          <div className="flex justify-between items-center pb-2 border-b border-zinc-200 dark:border-zinc-700">
            <span className="text-zinc-500 font-bold">Total Cobrado:</span>
            <span className="text-base font-black text-purple-600 dark:text-purple-400">
              S/ {comanda.total.toFixed(2)}
            </span>
          </div>

          <div className="flex justify-between items-center text-zinc-500">
            <span>Fecha y Hora:</span>
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              {timeFormatted} • {dateFormatted}
            </span>
          </div>

          <div className="flex justify-between items-center text-zinc-500">
            <span>Mozo:</span>
            <span className="font-bold text-zinc-800 dark:text-zinc-200">
              {comanda.waiter}
            </span>
          </div>

          {/* Payments detail */}
          {isMultiPayment ? (
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-700 space-y-2">
              <span className="text-[10px] font-black uppercase text-zinc-400 block">
                PAGOS REALIZADOS ({comanda.payments!.length}):
              </span>
              {comanda.payments!.map((pm, idx) => (
                <div key={idx} className="p-2 bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200/80 dark:border-zinc-700/60 flex justify-between items-center">
                  <div>
                    <span className="font-extrabold uppercase text-[11px] text-zinc-800 dark:text-zinc-200 block">
                      #{idx + 1} {pm.method}
                    </span>
                    {pm.reference && <span className="text-[10px] text-zinc-400 font-mono">Ref: {pm.reference}</span>}
                  </div>
                  <span className="font-black text-purple-700 dark:text-purple-300">
                    S/ {pm.amount.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          ) : p ? (
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-700 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-zinc-400 text-[10px] font-bold uppercase">Método:</span>
                <span className="font-extrabold uppercase text-zinc-800 dark:text-zinc-200">{p.method}</span>
              </div>
              {p.reference && (
                <div className="flex justify-between font-mono">
                  <span className="text-zinc-400 text-[10px] font-bold uppercase">Ref/Op:</span>
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">{p.reference}</span>
                </div>
              )}
              {p.operationDate && (
                <div className="flex justify-between font-mono">
                  <span className="text-zinc-400 text-[10px] font-bold uppercase">Fecha Op:</span>
                  <span className="text-zinc-700 dark:text-zinc-300">{p.operationDate}</span>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </Dialog>
  )
}
