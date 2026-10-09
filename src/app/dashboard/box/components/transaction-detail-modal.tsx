"use client"

import React, { useState } from "react"
import {
  X,
  Printer,
  Clock,
  Layers,
  User,
  Hash,
  Lock,
  Calendar,
  Receipt,
} from "lucide-react"
import { ClosedComanda } from "@/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

interface TransactionDetailModalProps {
  comanda: ClosedComanda | null
  isOpen: boolean
  onClose: () => void
  onReprint: (comanda: ClosedComanda) => void
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  comanda,
  isOpen,
  onClose,
  onReprint,
}) => {
  if (!isOpen || !comanda) return null

  const closedDate =
    comanda.closedAt instanceof Date
      ? comanda.closedAt
      : new Date(comanda.closedAt)

  const timeFormatted = closedDate.toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  })

  const dateFormatted = closedDate.toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })

  const methodStr = (comanda.payment?.method || "EFECTIVO").toUpperCase()
  const isYape = methodStr.includes("YAPE")
  const isPlin = methodStr.includes("PLIN")

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-lg w-full p-6 space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                DETALLE DE ATENCIÓN DE CAJA
              </span>
              {comanda.isGrouped && (
                <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 font-extrabold text-[10px] py-0.5 gap-1">
                  <Layers className="w-3 h-3" />
                  <span>Mesas Agrupadas</span>
                </Badge>
              )}
            </div>
            <h2 className="text-xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
              Mesa {comanda.tableLabel} — {comanda.floorName}
            </h2>
            <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium">
              <Clock className="w-3.5 h-3.5 text-zinc-400" />
              <span>{timeFormatted} · {dateFormatted}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Staff & Metadata Info */}
        <div className="grid grid-cols-2 gap-3 text-xs p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200/80 dark:border-zinc-800">
          <div>
            <span className="text-zinc-400 text-[10px] font-bold uppercase block">Mozo Asignado</span>
            <span className="font-bold text-zinc-800 dark:text-zinc-200">{comanda.waiter}</span>
          </div>
          <div>
            <span className="text-zinc-400 text-[10px] font-bold uppercase block">Atendido/Cajero</span>
            <span className="font-bold text-zinc-800 dark:text-zinc-200">{comanda.cashierName || "Caja General"}</span>
          </div>
        </div>

        {/* Consumo Line Items */}
        <div className="bg-zinc-50/70 dark:bg-zinc-800/30 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl p-4 space-y-3 max-h-60 overflow-y-auto scrollbar-thin">
          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 block">
            DESGLOSE DE CONSUMO
          </span>

          <div className="space-y-2.5 divide-y divide-zinc-100 dark:divide-zinc-800/60">
            {comanda.lines.map((line) => (
              <div key={line.id} className="pt-2.5 first:pt-0 flex items-center justify-between text-xs font-semibold">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-950 text-[#874800] dark:text-[#F39200] font-black flex items-center justify-center text-[11px] shrink-0">
                    {line.qty}x
                  </span>
                  <div>
                    <span className="text-zinc-900 dark:text-zinc-100">{line.name}</span>
                    {line.notes && (
                      <span className="text-[10px] text-zinc-400 block font-normal">
                        Nota: {line.notes}
                      </span>
                    )}
                  </div>
                </div>

                <span className="font-bold text-zinc-900 dark:text-zinc-100">
                  S/ {(line.price * line.qty).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-700 flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-zinc-400">
              TOTAL COBRADO
            </span>
            <span className="text-2xl font-black text-[#874800] dark:text-[#F39200] tracking-tight">
              S/ {comanda.total.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Payment & Voucher Info */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
              {comanda.payments && comanda.payments.length > 1
                ? `DETALLES DE PAGO (${comanda.payments.length} MÉTODOS)`
                : "DETALLES DEL PAGO"}
            </span>
            <Badge
              className={`font-black text-xs px-3 py-1 uppercase rounded-xl ${
                comanda.payments && comanda.payments.length > 1
                  ? "bg-amber-600 text-white"
                  : isYape
                  ? "bg-purple-600 text-white"
                  : isPlin
                  ? "bg-cyan-500 text-white"
                  : "bg-emerald-600 text-white"
              }`}
            >
              {comanda.payments && comanda.payments.length > 1
                ? "Dividido 🔀"
                : isYape
                ? "Yape 🟣"
                : isPlin
                ? "Plin 🔵"
                : "Efectivo 🟢"}
            </Badge>
          </div>

          {/* If Multiple Payments exist */}
          {comanda.payments && comanda.payments.length > 1 ? (
            <div className="space-y-2.5 pt-1">
              {comanda.payments.map((p, idx) => {
                const pMethodUpper = String(p.method).toUpperCase()
                const isPYape = pMethodUpper.includes("YAPE")
                const isPPlin = pMethodUpper.includes("PLIN")
                const isPCash = pMethodUpper.includes("EFECTIVO") || pMethodUpper.includes("CASH")

                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/60 space-y-1 text-xs"
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-1.5 font-extrabold text-zinc-900 dark:text-zinc-100">
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#ECE8DE] text-[#874800] dark:bg-amber-950 dark:text-amber-300">
                          Pago #{idx + 1}
                        </span>
                        <span>{pMethodUpper}</span>
                      </div>
                      <span className="font-black text-[#874800] dark:text-[#F39200] text-sm">
                        S/ {p.amount.toFixed(2)}
                      </span>
                    </div>

                    {isPCash && p.receivedAmount && p.receivedAmount > p.amount && (
                      <div className="flex justify-between text-[11px] text-zinc-500 pt-0.5">
                        <span>Recibido: S/ {p.receivedAmount.toFixed(2)}</span>
                        <span className="text-emerald-600 font-bold">Vuelto: S/ {(p.changeAmount || 0).toFixed(2)}</span>
                      </div>
                    )}

                    {(p.reference || p.securityCode) && (
                      <div className="flex items-center gap-2 text-[11px] text-zinc-500 font-mono pt-0.5">
                        {p.reference && <span>Ref: <strong>{p.reference}</strong></span>}
                        {p.securityCode && <span>· Cód: <strong>{p.securityCode}</strong></span>}
                      </div>
                    )}
                    {p.operationDate && (
                      <div className="text-[10px] text-zinc-400 font-mono">
                        Fecha Op: {p.operationDate}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            /* Single Payment display */
            <>
              {/* Operation & Security Code */}
              {(comanda.payment?.reference || comanda.payment?.securityCode) && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {comanda.payment?.reference && (
                    <div className="p-2.5 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl flex items-center gap-2 text-xs">
                      <Hash className="w-4 h-4 text-[#874800] dark:text-[#F39200] shrink-0" />
                      <div>
                        <span className="text-[10px] text-zinc-400 block font-bold">N° Operación</span>
                        <span className="font-mono font-black text-zinc-900 dark:text-zinc-100">
                          {comanda.payment.reference}
                        </span>
                      </div>
                    </div>
                  )}

                  {comanda.payment?.securityCode && (
                    <div className="p-2.5 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl flex items-center gap-2 text-xs">
                      <Lock className="w-4 h-4 text-[#874800] dark:text-[#F39200] shrink-0" />
                      <div>
                        <span className="text-[10px] text-zinc-400 block font-bold">Cód. Seguridad</span>
                        <span className="font-mono font-black text-zinc-900 dark:text-zinc-100">
                          {comanda.payment.securityCode}
                        </span>
                      </div>
                    </div>
                  )}
                  {comanda.payment?.operationDate && (
                    <div className="p-2.5 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl flex items-center gap-2 text-xs col-span-2">
                      <Calendar className="w-4 h-4 text-[#874800] dark:text-[#F39200] shrink-0" />
                      <div>
                        <span className="text-[10px] text-zinc-400 block font-bold">Fecha / Hora de Operación</span>
                        <span className="font-mono font-black text-zinc-900 dark:text-zinc-100">
                          {comanda.payment.operationDate}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Cash details */}
              {methodStr.includes("EFECTIVO") && (
                <div className="flex items-center justify-between text-xs text-zinc-500 pt-1">
                  <span>Monto recibido: <strong>S/ {(comanda.payment?.received || comanda.total).toFixed(2)}</strong></span>
                  {comanda.payment?.change !== undefined && comanda.payment.change > 0 && (
                    <span className="text-emerald-600 font-extrabold">Vuelto: S/ {comanda.payment.change.toFixed(2)}</span>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center gap-3 pt-2">
          <Button
            type="button"
            onClick={() => onReprint(comanda)}
            className="w-full bg-[#1A1A1A] hover:bg-black text-white font-extrabold text-xs py-3 rounded-xl gap-2 cursor-pointer shadow-md shadow-[#1A1A1A]/20"
          >
            <Printer className="w-4 h-4" />
            <span>Reimprimir Comprobante de Pago</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
