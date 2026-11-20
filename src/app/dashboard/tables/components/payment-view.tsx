"use client"

import React, { useState, useRef } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  Banknote,
  Camera,
  ImageIcon,
  CheckCircle2,
  Printer,
  Plus,
  Trash2,
  Layers,
  User,
  ShieldCheck,
  CreditCard,
  Receipt,
  Sparkles,
  Loader2,
  Calendar,
  Lock,
  Hash,
  Check,
  FileCheck,
  Coins,
  ArrowRight,
  RotateCcw,
  Edit3,
} from "lucide-react"
import { toast } from "sonner"
import { Table, TableOrder, Floor, PaymentMethod, PaymentInfo, OrderLine, PaymentDetailItem, ReceiptType } from "@/types/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { parseYapeReceipt } from "./yape-ocr-helper"
import { parsePlinReceipt } from "./plin-ocr-helper"
import { printPaymentReceipt } from "../utils/print-ticket"
import { SplitPaymentDialog } from "./split-payment-dialog"
import { CustomerAssignDialog } from "./customer-assign-dialog"
import { useAuth } from "@/app/auth/useAuth"
import { useTables } from "../useTables"

interface PaymentViewProps {
  table: Table
  order?: TableOrder
  floorName?: string
  totalAmount: number
  onBack: () => void
  onCloseOrder: (payment: PaymentInfo) => Promise<boolean> | void
}

export const PaymentView: React.FC<PaymentViewProps> = ({
  table,
  order,
  floorName,
  totalAmount,
  onBack,
  onCloseOrder,
}) => {
  const router = useRouter()
  const { token } = useAuth()
  const { updateTableCustomerAsync } = useTables()

  // Receipt and Customer Identification States
  const [receiptType, setReceiptType] = useState<ReceiptType>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`table_${table.id}_receipt_type`) as ReceiptType
      if (saved && (saved === "BOLETA" || saved === "FACTURA" || saved === "NOTA")) return saved
    }
    if (table.receiptType) return table.receiptType
    if (order?.receiptType) return order.receiptType
    const dni = table.customerDni || order?.customerDni || table.customer?.dni
    if (dni && dni.length === 11) return "FACTURA"
    if (dni && dni.length === 8) return "BOLETA"
    return "NOTA"
  })

  const [customerName, setCustomerName] = useState<string>(
    table.customerName || table.customer?.name || order?.customerName || order?.customer?.name || ""
  )
  const [customerDni, setCustomerDni] = useState<string>(
    table.customerDni || table.customer?.dni || order?.customerDni || order?.customer?.dni || ""
  )
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState<boolean>(false)

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("efectivo")
  const [receivedAmount, setReceivedAmount] = useState<string>("")
  const [reference, setReference] = useState<string>("")
  const [securityCode, setSecurityCode] = useState<string>("")
  const [operationDate, setOperationDate] = useState<string>("")
  const [shouldPrint, setShouldPrint] = useState<boolean>(true)

  // Split Payment States
  const [completedPayments, setCompletedPayments] = useState<PaymentDetailItem[]>([])
  const [isSplitDialogOpen, setIsSplitDialogOpen] = useState<boolean>(false)
  const [splitTargetAmount, setSplitTargetAmount] = useState<number | null>(null)

  // Voucher upload, Camera & OCR state
  const [voucherPreview, setVoucherPreview] = useState<string | null>(null)
  const [voucherName, setVoucherName] = useState<string>("")
  const [isOcrProcessing, setIsOcrProcessing] = useState<boolean>(false)
  const [ocrExtracted, setOcrExtracted] = useState<boolean>(false)

  // Success Post-Payment Summary State
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [completedSummary, setCompletedSummary] = useState<{
    tableLabel: string
    floorName?: string
    closedAt: string
    totalAmount: number
    waiterName: string
    cashierName: string
    customerName?: string
    customerDni?: string
    receiptType?: ReceiptType
    payment: PaymentInfo
    payments: PaymentDetailItem[]
    lines: {
      productName: string
      quantity: number
      unitPrice: number
      subtotal: number
      notes?: string
    }[]
  } | null>(null)

  const cameraInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Calculate dynamic balances
  const totalPaidSoFar = completedPayments.reduce((sum, p) => sum + p.amount, 0)
  const remainingBalance = Math.max(0, totalAmount - totalPaidSoFar)
  const currentPaymentAmount =
    splitTargetAmount != null
      ? Math.min(splitTargetAmount, remainingBalance)
      : remainingBalance

  const isPartialPayment = currentPaymentAmount < remainingBalance - 0.009
  const balanceAfterCurrent = Math.max(0, remainingBalance - currentPaymentAmount)

  // Extract all lines from rounds + draftLines
  const allLines: OrderLine[] = []
  if (order) {
    if (order.rounds) {
      order.rounds.forEach((r) => allLines.push(...r.lines))
    }
    if (order.draftLines) {
      allLines.push(...order.draftLines)
    }
  }

  // Merge same product items for clean display
  const mergedLinesMap: Record<string, OrderLine> = {}
  allLines.forEach((l) => {
    const key = `${l.productId}-${l.name}`
    if (mergedLinesMap[key]) {
      mergedLinesMap[key].qty += l.qty
    } else {
      mergedLinesMap[key] = { ...l }
    }
  })
  const mergedLines = Object.values(mergedLinesMap)

  // Total items calculation
  const totalItemCount = mergedLines.reduce((acc, l) => acc + l.qty, 0)

  // Cash change calculation for current payment
  const numReceived = parseFloat(receivedAmount) || 0
  const cashChange = Math.max(0, numReceived - currentPaymentAmount)

  // Reset form inputs for next payment round
  const resetCurrentPaymentForm = () => {
    setSplitTargetAmount(null)
    setReference("")
    setSecurityCode("")
    setOperationDate("")
    setReceivedAmount("")
    setVoucherPreview(null)
    setVoucherName("")
    setOcrExtracted(false)
  }

  // File Upload Handlers with Automatic OCR Extraction
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setVoucherName(file.name)
      const reader = new FileReader()
      reader.onloadend = async () => {
        const dataUrl = reader.result as string
        setVoucherPreview(dataUrl)
        setIsOcrProcessing(true)
        setOcrExtracted(false)
        const isPlinMethod = selectedMethod === "plin"
        toast.info(`Analizando comprobante de ${isPlinMethod ? "Plin" : "Yape"} con OCR...`, { icon: "🔍" })

        try {
          const ocrRes = isPlinMethod
            ? await parsePlinReceipt(dataUrl)
            : await parseYapeReceipt(dataUrl)

          setIsOcrProcessing(false)

          if (ocrRes.operationNumber) {
            setReference(ocrRes.operationNumber)
          }
          if (!isPlinMethod && (ocrRes as any).securityCode) {
            setSecurityCode((ocrRes as any).securityCode)
          } else if (isPlinMethod) {
            setSecurityCode("")
          }
          if (ocrRes.date) {
            setOperationDate(ocrRes.date)
          }

          if (ocrRes.operationNumber || ocrRes.date) {
            setOcrExtracted(true)
            toast.success(
              `✨ Datos de ${isPlinMethod ? "Plin" : "Yape"} reconocidos automáticamente (${ocrRes.operationNumber ? `Nro. Op: ${ocrRes.operationNumber}` : "datos detectados"})`
            )
          } else {
            toast.success(`Comprobante "${file.name}" cargado correctamente`)
          }
        } catch (err) {
          setIsOcrProcessing(false)
          toast.error("No se pudo procesar la imagen con OCR")
        }
      }
      reader.readAsDataURL(file)
    }
  }

  // Delete a previously registered partial payment before finalizing
  const handleRemovePartialPayment = (indexToRemove: number) => {
    const removed = completedPayments[indexToRemove]
    const updated = completedPayments.filter((_, idx) => idx !== indexToRemove)
    setCompletedPayments(updated)
    toast.info(`Pago de S/ ${removed.amount.toFixed(2)} eliminado de la cuenta`)
  }

  // Handle Payment Submit
  const handleConfirm = async () => {
    if (currentPaymentAmount <= 0) {
      toast.error("El monto a cobrar debe ser mayor a S/ 0.00")
      return
    }

    if (selectedMethod === "efectivo" && numReceived < currentPaymentAmount) {
      toast.error(
        `El monto recibido (S/ ${numReceived.toFixed(2)}) es menor al monto a cobrar (S/ ${currentPaymentAmount.toFixed(2)})`
      )
      return
    }

    if ((selectedMethod === "yape" || selectedMethod === "plin") && !reference.trim()) {
      toast.error(`Ingresa el número de operación de ${selectedMethod === "yape" ? "Yape" : "Plin"}`)
      return
    }

    const now = new Date().toISOString()
    const thisPayment: PaymentDetailItem = {
      method: selectedMethod,
      amount: currentPaymentAmount,
      receivedAmount: selectedMethod === "efectivo" ? (numReceived || currentPaymentAmount) : currentPaymentAmount,
      changeAmount: selectedMethod === "efectivo" ? cashChange : 0,
      reference: reference.trim() || undefined,
      securityCode: securityCode.trim() || undefined,
      operationDate: operationDate.trim() || undefined,
      paidAt: now,
    }

    // CASE 1: Partial payment (remaining balance still pending)
    if (isPartialPayment) {
      const updatedList = [...completedPayments, thisPayment]
      setCompletedPayments(updatedList)
      const nextRemaining = Math.max(0, remainingBalance - currentPaymentAmount)
      toast.success(
        `✅ Pago parcial #${updatedList.length} de S/ ${currentPaymentAmount.toFixed(2)} (${selectedMethod.toUpperCase()}) registrado. Saldo pendiente: S/ ${nextRemaining.toFixed(2)}`
      )
      resetCurrentPaymentForm()
      return
    }

    // CASE 2: Final Payment (completes 100% of the bill)
    const allFinalPayments = [...completedPayments, thisPayment]

    const user = useAuth.getState().user
    const cashierName = user
      ? `${user.firstName || ""}`.trim() || user.email || "Caja"
      : "Caja"

    const consolidatedPaymentInfo: PaymentInfo = {
      method: allFinalPayments.length === 1 ? selectedMethod : "dividido",
      amount: totalAmount,
      received: selectedMethod === "efectivo" ? (numReceived || currentPaymentAmount) : undefined,
      change: selectedMethod === "efectivo" ? cashChange : undefined,
      reference: reference.trim() || undefined,
      securityCode: securityCode.trim() || undefined,
      operationDate: operationDate.trim() || undefined,
      paymentDate: new Date(now).toLocaleDateString(),
      paymentTime: new Date(now).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      payments: allFinalPayments,
    }

    setIsSubmitting(true)

    const effectiveCustomerName =
      customerName ||
      table.customerName ||
      table.customer?.name ||
      order?.customerName ||
      order?.customer?.name ||
      ""
    const effectiveCustomerDni =
      customerDni ||
      table.customerDni ||
      table.customer?.dni ||
      order?.customerDni ||
      order?.customer?.dni ||
      ""

    if (token && (effectiveCustomerName || effectiveCustomerDni)) {
      try {
        await updateTableCustomerAsync(token, table.id, {
          name: effectiveCustomerName,
          dni: effectiveCustomerDni,
        })
      } catch (err) {
        console.warn("Could not sync customer during payment:", err)
      }
    }

    // Trigger Print Receipt if checked
    if (shouldPrint) {
      printPaymentReceipt({
        tableLabel: table.label,
        customerName: effectiveCustomerName,
        customerDni: effectiveCustomerDni,
        receiptType,
        closedAt: new Date(now),
        totalAmount,
        waiterName: table.waiter || "Mozo",
        cashierName,
        payment: {
          method: selectedMethod,
          amount: totalAmount,
          receivedAmount: selectedMethod === "efectivo" ? (numReceived || currentPaymentAmount) : currentPaymentAmount,
          changeAmount: selectedMethod === "efectivo" ? cashChange : 0,
          reference: reference.trim() || undefined,
          securityCode: securityCode.trim() || undefined,
          operationDate: operationDate.trim() || undefined,
        },
        payments: allFinalPayments.map((p) => ({
          method: String(p.method),
          amount: p.amount,
          receivedAmount: p.receivedAmount,
          changeAmount: p.changeAmount,
          reference: p.reference,
          securityCode: p.securityCode,
          operationDate: p.operationDate,
        })),
        lines: mergedLines.map((l) => ({
          productName: l.name,
          quantity: l.qty,
          unitPrice: l.price,
          subtotal: l.price * l.qty,
          notes: l.notes,
        })),
      })
    }

    try {
      const ok = await onCloseOrder(consolidatedPaymentInfo)
      if (ok !== false) {
        setCompletedSummary({
          tableLabel: table.label,
          floorName,
          closedAt: now,
          totalAmount,
          waiterName: table.waiter || "Mozo",
          cashierName,
          customerName: effectiveCustomerName,
          customerDni: effectiveCustomerDni,
          receiptType,
          payment: consolidatedPaymentInfo,
          payments: allFinalPayments,
          lines: mergedLines.map((l) => ({
            productName: l.name,
            quantity: l.qty,
            unitPrice: l.price,
            subtotal: l.price * l.qty,
            notes: l.notes,
          })),
        })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle Manual Reprint from Success Screen
  const handleReprint = () => {
    if (!completedSummary) return
    printPaymentReceipt({
      tableLabel: completedSummary.tableLabel,
      customerName: completedSummary.customerName,
      customerDni: completedSummary.customerDni,
      receiptType: completedSummary.receiptType,
      closedAt: new Date(completedSummary.closedAt),
      totalAmount: completedSummary.totalAmount,
      waiterName: completedSummary.waiterName,
      cashierName: completedSummary.cashierName,
      payment: {
        method: completedSummary.payment.method,
        amount: completedSummary.totalAmount,
        receivedAmount: completedSummary.payment.received || completedSummary.totalAmount,
        changeAmount: completedSummary.payment.change || 0,
        reference: completedSummary.payment.reference,
        securityCode: completedSummary.payment.securityCode,
      },
      payments: completedSummary.payments.map((p) => ({
        method: String(p.method),
        amount: p.amount,
        receivedAmount: p.receivedAmount,
        changeAmount: p.changeAmount,
        reference: p.reference,
        securityCode: p.securityCode,
        operationDate: p.operationDate,
      })),
      lines: completedSummary.lines,
    })
  }

  // ==========================================
  // VIEW B: POST-PAYMENT SUCCESS & TICKET SUMMARY
  // ==========================================
  if (completedSummary) {
    const isMultiPayment = completedSummary.payments.length > 1

    return (
      <div className="min-h-screen bg-zinc-50/60 dark:bg-zinc-950 p-4 sm:p-6 lg:p-8 space-y-6 flex flex-col items-center justify-center">
        <div className="max-w-xl w-full space-y-5">
          {/* Success Banner */}
          <div className="text-center space-y-2">
            <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-md">
              <Check className="w-9 h-9 stroke-[3]" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
              ¡Pago Exitoso y Mesa Liberada!
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 font-medium">
              La comanda de la <span className="font-bold text-zinc-900 dark:text-zinc-100">Mesa {completedSummary.tableLabel}</span> ha sido cobrada y cerrada exitosamente.
            </p>
          </div>

          {/* Ticket Receipt Card */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-7 space-y-5 shadow-xl">
            {/* Ticket Header */}
            <div className="text-center border-b border-dashed border-zinc-200 dark:border-zinc-800 pb-4 space-y-1">
              <span className="text-xs font-black uppercase tracking-widest text-[#874800] dark:text-[#F39200] block">
                RESTAURANTE ANTICUCHERÍA MATÍAS
              </span>
              <h3 className="font-black text-base text-zinc-900 dark:text-zinc-100">
                {completedSummary.receiptType === "FACTURA"
                  ? "FACTURA ELECTRÓNICA"
                  : completedSummary.receiptType === "BOLETA"
                  ? "BOLETA DE VENTA ELECTRÓNICA"
                  : "NOTA DE VENTA"}
              </h3>
              <p className="text-[11px] text-zinc-500 font-mono">
                {completedSummary.receiptType === "FACTURA"
                  ? `RUC: 20608542911 · SERIE: F001-000${completedSummary.tableLabel}`
                  : completedSummary.receiptType === "BOLETA"
                  ? `RUC: 20608542911 · SERIE: B001-000${completedSummary.tableLabel}`
                  : `TICKET SERIE: NV01-000${completedSummary.tableLabel}`}
              </p>
              <div className="flex items-center justify-center gap-3 text-xs text-zinc-500 font-medium pt-1 flex-wrap">
                <span>Mesa {completedSummary.tableLabel}</span>
                <span>•</span>
                <span>Mozo: {completedSummary.waiterName}</span>
                <span>•</span>
                <span>Cajero: {completedSummary.cashierName}</span>
              </div>
              <div className="pt-2 text-xs text-zinc-700 dark:text-zinc-300 font-semibold space-y-0.5 border-t border-dashed border-zinc-200 dark:border-zinc-800 mt-2">
                <div className="flex items-center justify-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#F39200]" />
                  <span>
                    {completedSummary.receiptType === "FACTURA" ? "RAZÓN SOCIAL: " : "CLIENTE: "}
                    <strong className="uppercase">
                      {completedSummary.customerName ||
                        (completedSummary.receiptType === "FACTURA" ? "EMPRESA" : "PÚBLICO GENERAL")}
                    </strong>
                  </span>
                </div>
                {completedSummary.customerDni && (
                  <p className="text-[11px] text-zinc-500 font-mono">
                    {completedSummary.receiptType === "FACTURA" ? "RUC: " : "DNI: "}
                    <strong>{completedSummary.customerDni}</strong>
                  </p>
                )}
              </div>
            </div>

            {/* Product Lines Breakdown */}
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1 scrollbar-thin">
              {completedSummary.lines.map((l, i) => (
                <div key={i} className="flex justify-between items-center text-xs py-1 border-b border-zinc-100 dark:border-zinc-800/60">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-[#874800] dark:text-[#F39200]">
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

            {/* Financial Summary & Breakdown of All Payments */}
            <div className="bg-[#F8F5EE] dark:bg-zinc-800/60 p-4 rounded-2xl space-y-3 border border-[#E5DFD3] dark:border-zinc-800 text-xs">
              {(completedSummary.receiptType === "FACTURA" || completedSummary.receiptType === "BOLETA") && (
                <div className="space-y-1 pb-2 border-b border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 font-medium">
                  <div className="flex justify-between items-center">
                    <span>OP. GRAVADA:</span>
                    <span>S/ {(completedSummary.totalAmount / 1.18).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>I.G.V. (18%):</span>
                    <span>S/ {(completedSummary.totalAmount - completedSummary.totalAmount / 1.18).toFixed(2)}</span>
                  </div>
                </div>
              )}

              <div className="flex justify-between items-center text-base font-black text-zinc-900 dark:text-zinc-100 border-b border-zinc-200 dark:border-zinc-700 pb-2">
                <span>TOTAL PAGADO:</span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  S/ {completedSummary.totalAmount.toFixed(2)}
                </span>
              </div>

              {/* Multiple or Single Payments Detail */}
              <div className="space-y-2 pt-1">
                <span className="text-[10px] font-black uppercase text-zinc-400 block tracking-wider">
                  {isMultiPayment ? `DETALLE DE PAGOS (${completedSummary.payments.length} MÉTODOS):` : "MÉTODO DE PAGO:"}
                </span>

                {completedSummary.payments.map((p, idx) => {
                  const pMethod = String(p.method).toUpperCase()
                  const isYape = pMethod.includes("YAPE")
                  const isPlin = pMethod.includes("PLIN")

                  return (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-700/60 space-y-1"
                    >
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                            {isMultiPayment ? `Pago ${idx + 1} (${pMethod}):` : pMethod}
                          </span>
                        </div>
                        <span className="font-black text-[#874800] dark:text-[#F39200]">
                          S/ {p.amount.toFixed(2)}
                        </span>
                      </div>

                      {p.receivedAmount && p.receivedAmount > p.amount && (
                        <div className="flex justify-between text-[11px] text-zinc-500">
                          <span>Recibido: S/ {p.receivedAmount.toFixed(2)}</span>
                          <span className="text-emerald-600 font-bold">Vuelto: S/ {(p.changeAmount || 0).toFixed(2)}</span>
                        </div>
                      )}

                      {p.reference && (
                        <div className="text-[11px] text-zinc-500 font-mono">
                          Ref/Op: <strong>{p.reference}</strong>
                          {p.securityCode ? ` · Cód: ${p.securityCode}` : ""}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Footer Brand Info */}
            <div className="text-center text-[11px] text-zinc-500 font-medium space-y-0.5 pt-1">
              <p>Restaurante Anticuchería Matías, gracias por su preferencia</p>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={handleReprint}
                className="py-3 px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer active:scale-95"
              >
                <Printer className="w-4 h-4 text-[#874800] dark:text-[#F39200]" />
                <span>Imprimir Comprobante</span>
              </button>

              <button
                type="button"
                onClick={() => router.push("/dashboard/tables")}
                className="py-3 px-4 rounded-xl bg-[#F39200] hover:bg-[#D97706] text-white font-black text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-[#F39200]/25 cursor-pointer active:scale-95"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Volver a Mesas</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ==========================================
  // VIEW A: PAYMENT FORM WORKSPACE
  // ==========================================
  return (
    <div className="min-h-screen bg-zinc-50/60 dark:bg-zinc-950 p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Hidden File Inputs: Camera (capture="environment") & Gallery */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Split Payment Dialog */}
      <SplitPaymentDialog
        isOpen={isSplitDialogOpen}
        onClose={() => setIsSplitDialogOpen(false)}
        totalAmount={totalAmount}
        alreadyPaid={totalPaidSoFar}
        remainingBalance={remainingBalance}
        onConfirmSplit={(amt) => {
          setSplitTargetAmount(amt)
          toast.success(`Monto de este pago fijado en S/ ${amt.toFixed(2)}`)
        }}
      />

      {/* Top Header Navigation (Clean & Well-Spaced) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 max-w-[1400px] mx-auto border-b border-zinc-200 dark:border-zinc-800 pb-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-bold shadow-2xs transition-all shrink-0 cursor-pointer"
            title="Regresar a la comanda de la mesa"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a Comanda</span>
          </button>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
                Cobro y Cierre de Mesa
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[#ECE8DE] text-[#874800] dark:bg-amber-950/60 dark:text-amber-300 border border-[#E5DFD3] dark:border-amber-900/40">
                Mesa {table.label}
              </span>
              {completedPayments.length > 0 && (
                <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 font-black text-[10px] py-0.5 gap-1">
                  <Coins className="w-3 h-3" />
                  <span>Pago Dividido en Curso ({completedPayments.length} registrado{completedPayments.length > 1 ? "s" : ""})</span>
                </Badge>
              )}
            </div>
            <p className="text-xs text-zinc-500 font-medium mt-0.5">
              {floorName || "Piso Principal"} • Mozo: {table.waiter || "Garzón"}
            </p>
          </div>
        </div>

        {/* Financial Badges on Header */}
        <div className="flex items-center gap-3 flex-wrap">
          {totalPaidSoFar > 0 && (
            <div className="bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 shadow-xs">
              <span className="text-[9px] uppercase font-black text-emerald-600 dark:text-emerald-400 block tracking-wider">
                PAGADO
              </span>
              <span className="text-sm font-black text-emerald-700 dark:text-emerald-300">
                S/ {totalPaidSoFar.toFixed(2)}
              </span>
            </div>
          )}

          <div className="flex items-center gap-3 bg-[#F8F5EE] dark:bg-zinc-800/60 px-4 py-2 rounded-2xl border border-[#E5DFD3] dark:border-zinc-700/60 shadow-xs">
            <Receipt className="w-5 h-5 text-[#F39200] shrink-0" />
            <div>
              <span className="text-[9px] uppercase font-black text-[#874800] dark:text-[#F39200] block tracking-wider">
                SALDO PENDIENTE
              </span>
              <span className="text-lg font-black text-[#874800] dark:text-[#F39200]">
                S/ {remainingBalance.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Responsive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-[1400px] mx-auto">
        {/* Left Column: Order Line Breakdown & Completed Payments */}
        <div className="lg:col-span-5 xl:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 space-y-5 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            {/* Comprobante & Cliente Selected Banner */}
            <div className="p-4 rounded-2xl bg-[#F8F5EE] dark:bg-zinc-800/70 border border-[#E5DFD3] dark:border-zinc-700 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-[#F39200]" />
                  <span className="text-[11px] font-black uppercase text-zinc-500 tracking-wider">
                    Comprobante
                  </span>
                </div>
                <Badge
                  className={`text-[10px] font-black uppercase px-2 py-0.5 border-0 ${
                    receiptType === "FACTURA"
                      ? "bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-300"
                      : receiptType === "BOLETA"
                      ? "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-300"
                      : "bg-amber-100 text-[#874800] dark:bg-amber-950 dark:text-amber-300"
                  }`}
                >
                  {receiptType === "FACTURA"
                    ? "Factura Electrónica"
                    : receiptType === "BOLETA"
                    ? "Boleta de Venta"
                    : "Nota de Venta"}
                </Badge>
              </div>

              <div className="flex items-start justify-between gap-2 pt-1 border-t border-zinc-200 dark:border-zinc-700/60">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-black text-zinc-900 dark:text-zinc-100 truncate flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#F39200] shrink-0" />
                    <span className="truncate">
                      {customerName || (receiptType === "FACTURA" ? "Empresa no especificada" : "Público General")}
                    </span>
                  </p>
                  {customerDni ? (
                    <p className="text-[11px] text-zinc-500 font-mono pl-5">
                      {receiptType === "FACTURA" ? "RUC" : "DNI"}: <strong>{customerDni}</strong>
                    </p>
                  ) : (
                    <p className="text-[11px] text-zinc-400 pl-5">
                      Sin DNI registrado
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCustomerModalOpen(true)}
                  className="rounded-xl text-[11px] font-bold h-7 px-2.5 shrink-0 border-[#E5DFD3] dark:border-zinc-700 hover:bg-white dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3 text-[#F39200]" />
                  <span>Modificar</span>
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#F39200]" />
                <h2 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
                  Detalle del Pedido
                </h2>
              </div>
              <span className="text-xs font-bold text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 rounded-full">
                {totalItemCount} {totalItemCount === 1 ? "producto" : "productos"}
              </span>
            </div>

            {/* Scrollable Order Items List */}
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1 scrollbar-thin">
              {mergedLines.length > 0 ? (
                mergedLines.map((line, idx) => (
                  <div
                    key={line.id || idx}
                    className="p-2.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800/80 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-xl bg-[#ECE8DE] text-[#874800] dark:bg-amber-950 dark:text-amber-300 font-extrabold text-[11px] flex items-center justify-center shrink-0">
                          {line.qty}x
                        </span>
                        <div className="truncate">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                              {line.name}
                            </p>
                            {line.isMenu && (
                              <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950 text-[#874800] dark:text-amber-300">
                                Menú
                              </span>
                            )}
                          </div>
                          {!line.dishEntry && (
                            <p className="text-[11px] text-zinc-500 font-medium">
                              S/ {line.price.toFixed(2)} c/u
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-black text-zinc-900 dark:text-zinc-100 shrink-0">
                        S/ {(line.price * line.qty).toFixed(2)}
                      </span>
                    </div>

                    {line.dishEntry && line.dishMain && (
                      <div className="pl-8 text-[10px] text-zinc-500 space-y-0.5">
                        <p>• Entrada: <span className="font-medium text-zinc-700 dark:text-zinc-300">{line.dishEntry}</span></p>
                        <p>• Fondo: <span className="font-medium text-zinc-700 dark:text-zinc-300">{line.dishMain}</span></p>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-xs text-zinc-400 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl">
                  No hay ítems registrados en esta comanda.
                </div>
              )}
            </div>

            {/* Registered Partial Payments List */}
            {completedPayments.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black text-amber-900 dark:text-amber-300 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                    <Coins className="w-3.5 h-3.5 text-amber-600" />
                    Pagos Parciales Registrados:
                  </span>
                  <span className="font-extrabold text-amber-800 dark:text-amber-400 text-xs">
                    {completedPayments.length} tramo{completedPayments.length > 1 ? "s" : ""}
                  </span>
                </div>

                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                  {completedPayments.map((cp, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-xl bg-white dark:bg-zinc-900 border border-amber-200/80 dark:border-amber-800/40 flex items-center justify-between text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-zinc-800 dark:text-zinc-200">
                            #{idx + 1} {String(cp.method).toUpperCase()}
                          </span>
                          {cp.reference && (
                            <span className="text-[10px] font-mono text-zinc-400">
                              (Ref: {cp.reference})
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-zinc-400 block">
                          Monto: <strong>S/ {cp.amount.toFixed(2)}</strong>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemovePartialPayment(idx)}
                        className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                        title="Eliminar este pago parcial"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Left Column Summary Footer */}
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-zinc-500">
              <span>Total de la Cuenta:</span>
              <span>S/ {totalAmount.toFixed(2)}</span>
            </div>

            {totalPaidSoFar > 0 && (
              <div className="flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <span>Total Ya Pagado:</span>
                <span>- S/ {totalPaidSoFar.toFixed(2)}</span>
              </div>
            )}

            <div className="flex items-center justify-between text-sm font-black text-[#874800] dark:text-[#F39200] p-3 bg-[#F8F5EE] dark:bg-zinc-800/60 rounded-2xl border border-[#E5DFD3] dark:border-zinc-700/60">
              <span>SALDO A PAGAR:</span>
              <span>S/ {remainingBalance.toFixed(2)}</span>
            </div>

            {/* Split Button Actions - Deshabilitado / Oculto */}
            {/*
            <div className="space-y-1.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsSplitDialogOpen(true)}
                className="w-full py-2.5 rounded-2xl text-[#874800] dark:text-amber-300 border-[#E5DFD3] dark:border-zinc-700 hover:bg-[#F8F5EE] dark:hover:bg-zinc-800 text-xs font-extrabold gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Dividir Pago / Cobro Parcial</span>
              </Button>

              {splitTargetAmount != null && (
                <button
                  type="button"
                  onClick={() => setSplitTargetAmount(null)}
                  className="w-full text-center text-[11px] font-bold text-zinc-500 hover:text-[#874800] dark:hover:text-[#F39200] flex items-center justify-center gap-1 cursor-pointer pt-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Cobrar Saldo Completo (S/ {remainingBalance.toFixed(2)})</span>
                </button>
              )}
            </div>
            */}
          </div>
        </div>

        {/* Right Column: Payment Method Selection & Actions */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          {/* Banner of Current Payment Target */}
          <div className="bg-[#874800] dark:bg-[#6b3900] text-white rounded-3xl p-5 shadow-lg shadow-[#874800]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-200 block">
                {isPartialPayment
                  ? `COBRO PARCIAL #${completedPayments.length + 1}`
                  : completedPayments.length > 0
                  ? `PAGO FINAL (SALDO RESTANTE)`
                  : `MONTO A COBRAR`}
              </span>
              <h3 className="text-2xl sm:text-3xl font-black tracking-tight">
                S/ {currentPaymentAmount.toFixed(2)}
              </h3>
            </div>

            {isPartialPayment && (
              <div className="bg-[#6b3900]/80 px-3.5 py-2 rounded-2xl border border-amber-400/30 text-right text-xs">
                <span className="text-[10px] text-amber-200 block font-semibold">
                  Quedará saldo pendiente:
                </span>
                <span className="font-black text-sm">
                  S/ {balanceAfterCurrent.toFixed(2)}
                </span>
              </div>
            )}
          </div>

          {/* Payment Method Selector Tabs */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-4 sm:p-6 shadow-sm">
            <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3">
              Selecciona Método de Pago para este Monto:
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(["efectivo", "yape", "plin"] as PaymentMethod[]).map((method) => {
                const isSelected = selectedMethod === method
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setSelectedMethod(method)}
                    className={`py-3.5 px-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-center gap-2 font-black text-xs transition-all cursor-pointer ${isSelected
                      ? "bg-[#874800] text-white border-[#874800] shadow-md shadow-[#874800]/20 scale-[1.02]"
                      : "bg-zinc-50 dark:bg-zinc-800/60 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100"
                      }`}
                  >
                    {method === "efectivo" ? (
                      <Banknote className="w-5 h-5" />
                    ) : (
                      <CreditCard className="w-5 h-5" />
                    )}
                    <span className="capitalize">{method}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Details Workspace for Yape / Plin */}
          {selectedMethod !== "efectivo" && (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
              {/* QR Image Box & Instructions */}
              <div className="flex flex-col md:flex-row items-center md:items-start gap-6 border-b border-zinc-100 dark:border-zinc-800 pb-6">
                <div className="flex flex-col items-center gap-2 shrink-0">
                  <div className="relative p-3 bg-white dark:bg-zinc-950 rounded-3xl border border-zinc-200 dark:border-zinc-700 shadow-sm">
                    <span className="absolute -top-2.5 left-4 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-[#874800] text-white">
                      {selectedMethod}
                    </span>
                    <Image
                      src={selectedMethod === "yape" ? "/images/qr-yape.png" : "/images/qr-plin.png"}
                      alt={`QR ${selectedMethod}`}
                      width={170}
                      height={170}
                      className="rounded-2xl object-contain"
                    />
                  </div>
                  <span className="text-sm font-black text-[#874800] dark:text-[#F39200] mt-1">
                    Monto: S/ {currentPaymentAmount.toFixed(2)}
                  </span>
                </div>

                <div className="space-y-2 text-center md:text-left">
                  <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                    Captura y Escaneo de Comprobante
                  </h3>
                  <p className="text-xs text-zinc-500 leading-relaxed max-w-md">
                    Toma una foto al celular del cliente o selecciona la imagen del recibo digital. Nuestro motor de OCR procesará la imagen únicamente en memoria local para extraer automáticamente el **Número de Operación** y **Código de Seguridad** (la imagen no se almacenará).
                  </p>
                </div>
              </div>

              {/* Dotted Upload Card */}
              <div className="border-2 border-dashed border-[#E5DFD3] dark:border-zinc-700 rounded-3xl p-6 sm:p-8 bg-[#F8F5EE]/40 dark:bg-zinc-800/30 space-y-5 text-center">
                <div className="w-14 h-14 rounded-2xl bg-[#ECE8DE] dark:bg-zinc-800 text-[#874800] dark:text-[#F39200] flex items-center justify-center mx-auto shadow-xs">
                  {isOcrProcessing ? (
                    <Loader2 className="w-7 h-7 animate-spin text-[#F39200]" />
                  ) : (
                    <Camera className="w-7 h-7" />
                  )}
                </div>

                <div className="space-y-1">
                  <h4 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                    Capturar Comprobante de {selectedMethod === "yape" ? "Yape" : "Plin"} (S/ {currentPaymentAmount.toFixed(2)})
                  </h4>
                  <p className="text-xs text-zinc-500">
                    Asegúrate de que la pantalla muestre claramente el número de operación
                  </p>
                </div>

                {/* Uploaded Voucher Preview */}
                {voucherPreview && (
                  <div className="p-4 bg-white dark:bg-zinc-900 rounded-2xl border border-emerald-300 dark:border-emerald-800 flex items-center justify-between gap-4 text-left max-w-md mx-auto shadow-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
                      <div className="truncate">
                        <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                          {voucherName || "Comprobante.png"}
                        </p>
                        <p className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                          ✓ Escaneada en memoria local (no se guardará)
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setVoucherPreview(null)
                        setVoucherName("")
                        setOcrExtracted(false)
                      }}
                      className="text-zinc-400 hover:text-rose-600 p-1.5 cursor-pointer"
                      title="Eliminar imagen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md mx-auto pt-2">
                  <Button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="bg-[#874800] hover:bg-[#6b3900] text-white font-extrabold text-xs py-3 px-5 rounded-2xl gap-2 shadow-md shadow-[#874800]/20 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Tomar Fotografía (Cámara)</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    className="border-[#E5DFD3] dark:border-zinc-700 hover:bg-[#F8F5EE] dark:hover:bg-zinc-800 text-[#874800] dark:text-amber-300 font-extrabold text-xs py-3 px-5 rounded-2xl gap-2 cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4" />
                    <span>Galería / Archivo</span>
                  </Button>
                </div>
              </div>

              {/* Extracted Yape Metadata Card */}
              {ocrExtracted && (
                <div className="p-3 bg-[#F8F5EE] dark:bg-zinc-800/60 border border-[#E5DFD3] dark:border-zinc-700 rounded-2xl flex items-center gap-2 text-xs font-bold text-[#874800] dark:text-[#F39200]">
                  <Sparkles className="w-4 h-4 text-[#F39200] shrink-0" />
                  <span>Datos reconocidos automáticamente por OCR (Puedes editar si lo deseas)</span>
                </div>
              )}

              {/* Extracted / Manual Fields Form */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {/* 1. Nro. de Operación */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                    <Hash className="w-3.5 h-3.5 text-[#F39200]" />
                    Nro. de Operación
                  </label>
                  <Input
                    type="text"
                    placeholder={selectedMethod === "plin" ? "Ej. 65078148 o 7B666E20AFEF" : "Ej. 19435083"}
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    className="bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2.5 font-mono font-bold"
                  />
                </div>

                {/* 2. Código de Seguridad (Sólo Yape) */}
                {selectedMethod === "yape" && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-[#F39200]" />
                      Código de Seguridad
                    </label>
                    <Input
                      type="text"
                      placeholder="Ej. 083"
                      value={securityCode}
                      onChange={(e) => setSecurityCode(e.target.value)}
                      className="bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2.5 font-mono font-bold"
                    />
                  </div>
                )}

                {/* 3. Fecha / Hora de Operación */}
                <div className={`space-y-1.5 ${selectedMethod === "yape" ? "sm:col-span-2" : "sm:col-span-1"}`}>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#F39200]" />
                    Fecha / Hora de Operación
                  </label>
                  <Input
                    type="text"
                    placeholder="Ej. 30 Jul 2026 02:44 PM"
                    value={operationDate}
                    onChange={(e) => setOperationDate(e.target.value)}
                    className="bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2.5 font-mono font-bold"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Details Workspace for Efectivo */}
          {selectedMethod === "efectivo" && (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
              <div className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400 font-extrabold text-base border-b border-zinc-100 dark:border-zinc-800 pb-4">
                <Banknote className="w-6 h-6" />
                <span>Pago en Efectivo (Monto a Cobrar: S/ {currentPaymentAmount.toFixed(2)})</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-black text-zinc-900 dark:text-zinc-100">
                    Monto Recibido del Cliente (S/)
                  </label>
                  <Input
                    type="number"
                    step="0.50"
                    min="0"
                    placeholder={`Ej. ${(Math.ceil(currentPaymentAmount / 10) * 10).toFixed(2)}`}
                    value={receivedAmount}
                    onChange={(e) => setReceivedAmount(e.target.value)}
                    className="bg-zinc-50 dark:bg-zinc-800/60 text-lg font-black py-3 h-12"
                  />
                </div>

                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-3xl flex flex-col justify-center">
                  <span className="text-xs uppercase font-black tracking-wider text-emerald-700 dark:text-emerald-400">
                    Vuelto a Entregar
                  </span>
                  <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                    S/ {cashChange.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Quick Cash Bills (3 columns proportional grid with regular weight) */}
              <div className="space-y-3 pt-2">
                <span className="text-sm font-black text-zinc-900 dark:text-zinc-100 block">
                  Billetes Rápidos:
                </span>
                <div className="grid grid-cols-3 gap-3">
                  {[10, 20, 50, 100, 200].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setReceivedAmount(amt.toFixed(2))}
                      className="py-3.5 px-2 sm:px-4 bg-zinc-50 dark:bg-zinc-800/80 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-400 text-zinc-900 dark:text-zinc-100 rounded-2xl text-base sm:text-lg font-medium whitespace-nowrap transition-all cursor-pointer border border-zinc-200 dark:border-zinc-700 text-center shadow-xs active:scale-95 flex items-center justify-center"
                    >
                      S/ {amt.toFixed(2)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Footer Confirmation Options */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 space-y-4 shadow-sm">
            {!isPartialPayment && (
              <label className="flex items-center gap-3 text-xs font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={shouldPrint}
                  onChange={(e) => setShouldPrint(e.target.checked)}
                  className="w-4 h-4 rounded-md accent-[#F39200] cursor-pointer"
                />
                <Printer className="w-4.5 h-4.5 text-[#F39200]" />
                <span>Imprimir comprobante al confirmar cierre</span>
              </label>
            )}

            <Button
              type="button"
              onClick={handleConfirm}
              disabled={isSubmitting}
              className={`w-full py-4 h-14 text-white font-extrabold text-base rounded-2xl shadow-lg gap-2.5 cursor-pointer transition-all active:scale-[0.99] ${
                isPartialPayment
                  ? "bg-amber-600 hover:bg-amber-700 shadow-amber-600/30"
                  : "bg-[#F39200] hover:bg-[#D97706] shadow-[#F39200]/25"
              }`}
            >
              {isSubmitting ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : isPartialPayment ? (
                <>
                  <Coins className="w-6 h-6" />
                  <span>Registrar Pago Parcial (S/ {currentPaymentAmount.toFixed(2)})</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-6 h-6" />
                  <span>
                    {completedPayments.length > 0
                      ? `Confirmar Pago Final y Liberar Mesa (S/ ${currentPaymentAmount.toFixed(2)})`
                      : `Confirmar Pago y Liberar Mesa`}
                  </span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Customer / Comprobante Edit Modal */}
      <CustomerAssignDialog
        isOpen={isCustomerModalOpen}
        tableLabel={`Mesa ${table.label}`}
        title="Modificar Tipo de Comprobante y Cliente"
        confirmButtonText="Guardar Cambios"
        initialData={{
          dni: customerDni,
          name: customerName,
          receiptType: receiptType,
        }}
        isEditMode={true}
        onClose={() => setIsCustomerModalOpen(false)}
        onConfirm={async (data) => {
          setReceiptType(data.receiptType)
          setCustomerName(data.name)
          setCustomerDni(data.dni)
          try {
            localStorage.setItem(`table_${table.id}_receipt_type`, data.receiptType)
          } catch {}
          if (token) {
            await updateTableCustomerAsync(token, table.id, {
              dni: data.dni,
              name: data.name,
              phone: data.phone,
              email: data.email,
            })
          }
          setIsCustomerModalOpen(false)
          toast.success(
            `Comprobante actualizado a: ${
              data.receiptType === "FACTURA"
                ? "Factura Electrónica"
                : data.receiptType === "BOLETA"
                ? "Boleta de Venta"
                : "Nota de Venta"
            }`
          )
        }}
      />
    </div>
  )
}
