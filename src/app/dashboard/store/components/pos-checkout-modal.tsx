"use client"

import React, { useState } from "react"
import Image from "next/image"
import {
  X,
  Banknote,
  Smartphone,
  CreditCard,
  Printer,
  CheckCircle2,
  Receipt,
  Check,
  ShieldCheck,
  RotateCcw,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { printPaymentReceipt } from "@/app/dashboard/tables/utils/print-ticket"
import { useAuth } from "@/app/auth/useAuth"

export interface CartItem {
  id: string | number
  name: string
  price: number
  qty: number
  stock: number
}

interface PosCheckoutModalProps {
  isOpen: boolean
  onClose: () => void
  items: CartItem[]
  totalAmount: number
  onSuccessSale: () => void
}

export const PosCheckoutModal: React.FC<PosCheckoutModalProps> = ({
  isOpen,
  onClose,
  items,
  totalAmount,
  onSuccessSale,
}) => {
  const { user } = useAuth()
  const [method, setMethod] = useState<"efectivo" | "yape" | "plin" | "tarjeta">("efectivo")
  const [receivedAmount, setReceivedAmount] = useState<string>("")
  const [reference, setReference] = useState<string>("")
  const [shouldPrint, setShouldPrint] = useState<boolean>(true)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

  // Success summary state
  const [completedSummary, setCompletedSummary] = useState<{
    closedAt: string
    totalAmount: number
    cashierName: string
    payment: {
      method: string
      received?: number
      change?: number
      reference?: string
    }
    lines: {
      productName: string
      quantity: number
      unitPrice: number
      subtotal: number
    }[]
  } | null>(null)

  if (!isOpen) return null

  const numReceived = parseFloat(receivedAmount) || 0
  const cashChange = Math.max(0, numReceived - totalAmount)

  const handleConfirm = async () => {
    if (method === "efectivo" && numReceived < totalAmount) {
      toast.error(
        `El monto recibido (S/ ${numReceived.toFixed(2)}) es menor al total a pagar (S/ ${totalAmount.toFixed(2)})`
      )
      return
    }

    if ((method === "yape" || method === "plin") && !reference.trim()) {
      toast.error(`Ingresa el número de operación de ${method === "yape" ? "Yape" : "Plin"}`)
      return
    }

    setIsSubmitting(true)
    const now = new Date().toISOString()
    const cashierName = user
      ? `${user.firstName || ""}`.trim() || user.email || "Caja"
      : "Caja Bodega"

    const saleLines = items.map((it) => ({
      productName: it.name,
      quantity: it.qty,
      unitPrice: it.price,
      subtotal: it.price * it.qty,
    }))

    // Print Receipt
    if (shouldPrint) {
      printPaymentReceipt({
        tableLabel: "Mostrador",
        closedAt: new Date(now),
        totalAmount,
        waiterName: "Venta Directa",
        cashierName,
        payment: {
          method,
          amount: totalAmount,
          receivedAmount: method === "efectivo" ? numReceived || totalAmount : totalAmount,
          changeAmount: method === "efectivo" ? cashChange : 0,
          reference: reference.trim() || undefined,
        },
        lines: saleLines,
      })
    }

    // Save summary and notify parent to discount stock and clear cart
    setCompletedSummary({
      closedAt: now,
      totalAmount,
      cashierName,
      payment: {
        method,
        received: method === "efectivo" ? numReceived || totalAmount : undefined,
        change: method === "efectivo" ? cashChange : undefined,
        reference: reference.trim() || undefined,
      },
      lines: saleLines,
    })

    onSuccessSale()
    setIsSubmitting(false)
  }

  const handleReprint = () => {
    if (!completedSummary) return
    printPaymentReceipt({
      tableLabel: "Mostrador",
      closedAt: new Date(completedSummary.closedAt),
      totalAmount: completedSummary.totalAmount,
      waiterName: "Venta Directa",
      cashierName: completedSummary.cashierName,
      payment: {
        method: completedSummary.payment.method,
        amount: completedSummary.totalAmount,
        receivedAmount: completedSummary.payment.received || completedSummary.totalAmount,
        changeAmount: completedSummary.payment.change || 0,
        reference: completedSummary.payment.reference,
      },
      lines: completedSummary.lines,
    })
  }

  const handleResetAndClose = () => {
    setCompletedSummary(null)
    setReceivedAmount("")
    setReference("")
    onClose()
  }

  // ==========================================
  // VIEW B: SALE SUCCESS RECEIPT
  // ==========================================
  if (completedSummary) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl w-full max-w-lg shadow-2xl p-6 sm:p-7 space-y-5 animate-in zoom-in-95 duration-150">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-md">
              <Check className="w-8 h-8 stroke-[3]" />
            </div>
            <h2 className="text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
              ¡Venta de Bodega Exitosa!
            </h2>
            <p className="text-xs text-zinc-500 font-medium">
              Comprobante registrado y stock descontado correctamente.
            </p>
          </div>

          {/* Ticket Card */}
          <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700/80 rounded-2xl p-4 space-y-3">
            <div className="text-center border-b border-dashed border-zinc-200 dark:border-zinc-700 pb-3 space-y-0.5">
              <span className="text-[11px] font-black uppercase tracking-widest text-purple-600 dark:text-purple-400 block">
                LA CHICHARRONERIA
              </span>
              <h4 className="font-black text-sm text-zinc-900 dark:text-zinc-100">
                NOTA DE VENTA
              </h4>
              <p className="text-[11px] text-zinc-500 font-medium">
                Venta Directa de Mostrador
              </p>
            </div>

            {/* Lines */}
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 text-xs">
              {completedSummary.lines.map((l, i) => (
                <div key={i} className="flex justify-between items-center py-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-purple-600 dark:text-purple-400">
                      {l.quantity} X
                    </span>
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      {l.productName}
                    </span>
                  </div>
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">
                    S/ {l.subtotal.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Financials */}
            <div className="border-t border-zinc-200 dark:border-zinc-700 pt-2 space-y-1 text-xs">
              <div className="flex justify-between items-center text-sm font-black text-zinc-900 dark:text-zinc-100">
                <span>TOTAL PAGADO:</span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  S/ {completedSummary.totalAmount.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between text-zinc-600 dark:text-zinc-400 font-medium text-[11px]">
                <span>Método:</span>
                <span className="font-extrabold uppercase text-zinc-900 dark:text-zinc-100">
                  {completedSummary.payment.method}
                </span>
              </div>

              {completedSummary.payment.received && (
                <div className="flex justify-between text-zinc-600 dark:text-zinc-400 font-medium text-[11px]">
                  <span>Recibido:</span>
                  <span>S/ {completedSummary.payment.received.toFixed(2)}</span>
                </div>
              )}

              {completedSummary.payment.change !== undefined && (
                <div className="flex justify-between text-zinc-600 dark:text-zinc-400 font-medium text-[11px]">
                  <span>Vuelto:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    S/ {completedSummary.payment.change.toFixed(2)}
                  </span>
                </div>
              )}
            </div>

            {/* CodeLabs footer */}
            <div className="text-center text-[9px] text-zinc-400 pt-2 border-t border-dashed border-zinc-200 dark:border-zinc-700 space-y-0.5">
              <p className="font-bold text-zinc-600 dark:text-zinc-300">¡GRACIAS POR SU PREFERENCIA!</p>
              <p>Created by CodeLabs</p>
              <p className="text-purple-600 dark:text-purple-400 font-medium">https://codelabs-solutions.com</p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleReprint}
              className="rounded-xl text-xs font-bold gap-1.5 shadow-2xs"
            >
              <Printer className="w-4 h-4 text-purple-600" />
              <span>Reimprimir</span>
            </Button>

            <Button
              type="button"
              onClick={handleResetAndClose}
              className="bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold gap-1.5 shadow-md shadow-purple-600/30"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Nueva Venta</span>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // ==========================================
  // VIEW A: CHECKOUT FORM
  // ==========================================
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl w-full max-w-lg shadow-2xl p-6 sm:p-7 space-y-5 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-black text-zinc-900 dark:text-zinc-100">
                Cobro de Venta Directa
              </h2>
              <p className="text-[11px] text-zinc-500 font-medium">
                {items.length} {items.length === 1 ? "artículo" : "artículos"} • Mostrador Bodega
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Total Badge */}
        <div className="p-4 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/60 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-black text-purple-600 dark:text-purple-400 tracking-wider block">
              TOTAL A COBRAR
            </span>
            <span className="text-2xl font-black text-purple-700 dark:text-purple-300">
              S/ {totalAmount.toFixed(2)}
            </span>
          </div>
          <span className="px-3 py-1 bg-white dark:bg-zinc-900 text-purple-700 dark:text-purple-300 rounded-full text-xs font-black shadow-2xs">
            {items.reduce((s, i) => s + i.qty, 0)} u.
          </span>
        </div>

        {/* Payment Methods Tabs */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
            Método de Pago
          </label>
          <div className="grid grid-cols-4 gap-2">
            {[
              { id: "efectivo", label: "Efectivo", icon: Banknote },
              { id: "yape", label: "Yape", icon: Smartphone },
              { id: "plin", label: "Plin", icon: Smartphone },
              { id: "tarjeta", label: "Tarjeta", icon: CreditCard },
            ].map((m) => {
              const Icon = m.icon
              const isSelected = method === m.id

              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id as any)}
                  className={`p-3 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    isSelected
                      ? "border-purple-600 bg-purple-50/80 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 shadow-sm"
                      : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{m.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Cash Calculation */}
        {method === "efectivo" && (
          <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700/80 rounded-2xl space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                  Monto Recibido (S/)
                </label>
                <Input
                  type="number"
                  step="0.50"
                  min="0"
                  placeholder={`Ej. ${(Math.ceil(totalAmount / 10) * 10).toFixed(2)}`}
                  value={receivedAmount}
                  onChange={(e) => setReceivedAmount(e.target.value)}
                  className="bg-white dark:bg-zinc-900 text-sm font-black py-2"
                />
              </div>

              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-xl flex flex-col justify-center text-right">
                <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-400">
                  Vuelto a Entregar
                </span>
                <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                  S/ {cashChange.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Quick cash pills (3 columns grid layout with regular weight) */}
            <div className="space-y-2 pt-1">
              <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block">
                Billetes Rápidos:
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {[10, 20, 50, 100, 200].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setReceivedAmount(amt.toFixed(2))}
                    className="py-3 px-2 sm:px-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-2xl text-base sm:text-lg font-medium whitespace-nowrap text-zinc-900 dark:text-zinc-100 hover:border-purple-500 hover:bg-purple-50/50 dark:hover:bg-purple-950/40 hover:text-purple-700 dark:hover:text-purple-300 transition-all cursor-pointer text-center shadow-xs active:scale-95 flex items-center justify-center"
                  >
                    S/ {amt.toFixed(2)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Yape / Plin Reference & QR */}
        {(method === "yape" || method === "plin") && (
          <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700/80 rounded-2xl space-y-3">
            <div className="flex items-center gap-4">
              <div className="relative p-2 bg-white dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-xs shrink-0">
                <Image
                  src={method === "yape" ? "/images/qr-yape.png" : "/images/qr-plin.png"}
                  alt={`QR ${method}`}
                  width={90}
                  height={90}
                  className="rounded-lg object-contain"
                />
              </div>
              <div className="space-y-1">
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-purple-600 text-white inline-block">
                  QR {method === "yape" ? "Yape" : "Plin"}
                </span>
                <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                  Escanea para pagar S/ {totalAmount.toFixed(2)}
                </p>
                <p className="text-[10px] text-zinc-500">
                  Ingresa el número de operación luego de transferir.
                </p>
              </div>
            </div>

            <div className="space-y-1.5 pt-1 border-t border-zinc-200 dark:border-zinc-700/60">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Número de Operación ({method === "yape" ? "Yape" : "Plin"})
              </label>
              <Input
                type="text"
                placeholder="Ej. 12345678"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className="bg-white dark:bg-zinc-900 text-xs font-bold py-2 rounded-xl"
              />
            </div>
          </div>
        )}

        {/* Print Checkbox */}
        <label className="flex items-center gap-2.5 text-xs font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={shouldPrint}
            onChange={(e) => setShouldPrint(e.target.checked)}
            className="w-4 h-4 rounded-md accent-purple-600 cursor-pointer"
          />
          <Printer className="w-4 h-4 text-purple-600" />
          <span>Imprimir comprobante al confirmar</span>
        </label>

        {/* Submit */}
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-xl text-xs font-bold"
          >
            Cancelar
          </Button>

          <Button
            type="button"
            disabled={isSubmitting}
            onClick={handleConfirm}
            className="bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black gap-2 shadow-lg shadow-purple-600/30 px-5 py-2.5"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isSubmitting ? "Procesando..." : `Confirmar Cobro · S/ ${totalAmount.toFixed(2)}`}</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
