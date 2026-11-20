"use client"

import React, { useState, useRef } from "react"
import Image from "next/image"
import {
  X,
  ArrowLeft,
  QrCode,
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
} from "lucide-react"
import { toast } from "sonner"
import { Table, TableOrder, PaymentMethod, PaymentInfo, OrderLine } from "@/types/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { parseYapeReceipt } from "./yape-ocr-helper"
import { parsePlinReceipt } from "./plin-ocr-helper"
import { printPaymentReceipt } from "../utils/print-ticket"
import { useAuth } from "@/app/auth/useAuth"


interface TablePaymentModalProps {
  table: Table
  order?: TableOrder
  totalAmount: number
  isOpen: boolean
  onClose: () => void
  onCloseOrder: (payment: PaymentInfo) => void
}

export const TablePaymentModal: React.FC<TablePaymentModalProps> = ({
  table,
  order,
  totalAmount,
  isOpen,
  onClose,
  onCloseOrder,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("yape")
  const [receivedAmount, setReceivedAmount] = useState<string>("")
  const [reference, setReference] = useState<string>("")
  const [securityCode, setSecurityCode] = useState<string>("")
  const [operationDate, setOperationDate] = useState<string>("")
  const [shouldPrint, setShouldPrint] = useState<boolean>(true)

  // Voucher upload & Camera state
  const [voucherPreview, setVoucherPreview] = useState<string | null>(null)
  const [voucherName, setVoucherName] = useState<string>("")

  const cameraInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen) return null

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

  // Cash change calculation
  const numReceived = parseFloat(receivedAmount) || 0
  const cashChange = Math.max(0, numReceived - totalAmount)

  // File Upload Handlers with Automatic OCR Extraction
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setVoucherName(file.name)
      const reader = new FileReader()
      reader.onloadend = async () => {
        const dataUrl = reader.result as string
        setVoucherPreview(dataUrl)

        const isPlinMethod = selectedMethod === "plin"
        toast.info(`Analizando comprobante de ${isPlinMethod ? "Plin" : "Yape"} con OCR...`, { icon: "🔍" })

        try {
          const ocrRes = isPlinMethod
            ? await parsePlinReceipt(dataUrl)
            : await parseYapeReceipt(dataUrl)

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

          toast.success(
            `✨ Datos de ${isPlinMethod ? "Plin" : "Yape"} reconocidos automáticamente (${ocrRes.operationNumber ? `Nro. Op: ${ocrRes.operationNumber}` : "datos detectados"})`
          )
        } catch (err) {
          toast.success(`Comprobante "${file.name}" cargado exitosamente`)
        }
      }
      reader.readAsDataURL(file)
    }
  }

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault()

    if (selectedMethod === "efectivo") {
      if (numReceived > 0 && numReceived < totalAmount) {
        toast.error(`El monto recibido (S/ ${numReceived.toFixed(2)}) es menor al total a cobrar`)
        return
      }
    }

    const now = new Date()
    const paymentInfo: PaymentInfo = {
      method: selectedMethod,
      received: selectedMethod === "efectivo" ? (numReceived || totalAmount) : totalAmount,
      change: selectedMethod === "efectivo" ? cashChange : 0,
      reference: reference.trim() || undefined,
      securityCode: selectedMethod === "yape" ? (securityCode.trim() || undefined) : undefined,
      operationDate: operationDate.trim() || undefined,
      paymentDate: now.toLocaleDateString(),
      paymentTime: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    }

    if (shouldPrint) {
      const user = useAuth.getState().user
      const cashierName = user
        ? `${user.firstName || ""}`.trim() || user.email || "Caja"
        : "Caja"

      printPaymentReceipt({
        tableLabel: table.label,
        customerName:
          table.customerName ||
          table.customer?.name ||
          order?.customerName ||
          order?.customer?.name ||
          "Público General",
        customerDni:
          table.customerDni ||
          table.customer?.dni ||
          order?.customerDni ||
          order?.customer?.dni,
        closedAt: now,
        totalAmount,
        waiterName: table.waiter || "Mozo",
        cashierName,
        payment: {
          method: selectedMethod,
          amount: totalAmount,
          receivedAmount: selectedMethod === "efectivo" ? (numReceived || totalAmount) : totalAmount,
          changeAmount: selectedMethod === "efectivo" ? cashChange : 0,
          reference: reference.trim() || undefined,
          securityCode: selectedMethod === "yape" ? (securityCode.trim() || undefined) : undefined,
        },
        lines: mergedLines.map((l) => ({
          productName: l.name,
          quantity: l.qty,
          unitPrice: l.price,
          subtotal: l.price * l.qty,
          notes: l.notes,
        })),
      })
    }

    onCloseOrder(paymentInfo)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      {/* Hidden File Inputs */}
      <input
        type="file"
        accept="image/*"
        capture="environment"
        ref={cameraInputRef}
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-5xl w-full p-4 sm:p-6 lg:p-8 space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[94vh] flex flex-col justify-between overflow-y-auto">
        {/* Header Breadcrumb & Controls */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-2xl transition-all shadow-xs cursor-pointer"
              title="Volver"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
                Cobro y Liberación de Mesa
              </h2>
              <div className="flex items-center gap-3 text-xs text-zinc-500 font-medium mt-0.5 flex-wrap">
                <span className="font-bold text-zinc-800 dark:text-zinc-200">
                  Mesa {table.label}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5" />
                  {table.floorName || "Primer Piso"}
                </span>
                {table.waiter && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      Atendido por: {table.waiter}
                    </span>
                  </>
                )}
                <span>•</span>
                <span className="flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-lg">
                  <User className="w-3.5 h-3.5 text-[#F39200]" />
                  Cliente: {table.customerName || table.customer?.name || order?.customerName || "Público General"}
                  {(table.customerDni || order?.customerDni) ? ` (${table.customerDni || order?.customerDni})` : ""}
                </span>
              </div>
            </div>
          </div>

          <Button
            variant="outline"
            onClick={onClose}
            className="gap-2 rounded-2xl text-xs font-bold border-zinc-300 dark:border-zinc-700 cursor-pointer hidden sm:flex"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver</span>
          </Button>
        </div>

        {/* Main Content Layout (2 Columns) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-1">
          {/* Left Column: Order Summary */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-800 rounded-3xl p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#E5DFD3] dark:border-zinc-800 pb-3">
                <span className="text-xs font-black uppercase tracking-wider text-zinc-500">
                  Resumen del Pedido
                </span>
                <span className="text-xs font-bold bg-[#F39200]/20 dark:bg-[#F39200]/30 text-[#874800] dark:text-[#F39200] px-2.5 py-0.5 rounded-full">
                  {totalItemCount} {totalItemCount === 1 ? "Item" : "Items"}
                </span>
              </div>

              {/* Items List */}
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {mergedLines.length === 0 ? (
                  <p className="text-xs text-zinc-400 italic py-4 text-center">
                    No hay productos registrados en el pedido.
                  </p>
                ) : (
                  mergedLines.map((line) => (
                    <div
                      key={line.id}
                      className="text-xs p-2 rounded-xl hover:bg-[#F8F5EE] dark:hover:bg-zinc-800/50 transition-colors space-y-1"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-black text-[#874800] dark:text-[#F39200] bg-[#F39200]/15 dark:bg-[#F39200]/25 px-2 py-0.5 rounded-md text-[11px]">
                            {line.qty}x
                          </span>
                          <span className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                            {line.name}
                          </span>
                          {line.isMenu && (
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-[#ECE8DE] dark:bg-zinc-800 text-[#1A1A1A] dark:text-zinc-200">
                              Menú
                            </span>
                          )}
                        </div>
                        <span className="font-extrabold text-zinc-900 dark:text-zinc-100 shrink-0">
                          S/ {(line.price * line.qty).toFixed(2)}
                        </span>
                      </div>

                      {line.dishEntry && line.dishMain && (
                        <div className="pl-8 text-[11px] text-zinc-500 space-y-0.5">
                          <p>• Entrada: <span className="font-medium text-zinc-700 dark:text-zinc-300">{line.dishEntry}</span></p>
                          <p>• Fondo: <span className="font-medium text-zinc-700 dark:text-zinc-300">{line.dishMain}</span></p>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Total Box */}
              <div className="pt-4 border-t border-[#E5DFD3] dark:border-zinc-800 flex items-center justify-between">
                <span className="text-xs font-black uppercase text-zinc-500 tracking-wider">
                  Total a Cobrar
                </span>
                <span className="text-2xl font-black text-[#874800] dark:text-[#F39200]">
                  S/ {totalAmount.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Split Account Card Button */}
            <button
              type="button"
              onClick={() => toast.info("Función de División de Pedido activada. Puedes seleccionar montos parciales.")}
              className="w-full py-3.5 px-4 rounded-3xl border-2 border-dashed border-[#F39200]/40 dark:border-[#F39200]/30 bg-[#F39200]/10 dark:bg-[#F39200]/15 text-[#874800] dark:text-[#F39200] font-extrabold text-xs flex items-center justify-center gap-2 hover:bg-[#F39200]/20 transition-all cursor-pointer shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>Dividir Pedido / Cuentas Separadas</span>
            </button>
          </div>

          {/* Right Column: Payment Methods & Upload */}
          <div className="lg:col-span-7 space-y-5">
            {/* Payment Method Selector Tabs */}
            <div className="space-y-2">
              <label className="block text-xs font-black uppercase tracking-wider text-zinc-500">
                Selecciona Método de Pago
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  {
                    id: "yape",
                    name: "Yape",
                    subtitle: "Digital QR",
                    accent: "border-[#874800] bg-[#F39200]/15 text-[#874800] dark:bg-[#F39200]/20 dark:text-[#F39200]",
                  },
                  {
                    id: "plin",
                    name: "Plin",
                    subtitle: "Digital QR",
                    accent: "border-cyan-500 bg-cyan-50/40 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300",
                  },
                  {
                    id: "efectivo",
                    name: "Efectivo",
                    subtitle: "Billetes / Moneda",
                    accent: "border-[#059669] bg-emerald-50/40 text-[#059669] dark:bg-emerald-950/40 dark:text-emerald-300",
                  },
                ].map((m) => {
                  const isSelected = selectedMethod === m.id
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMethod(m.id as PaymentMethod)}
                      className={`flex flex-col items-center justify-center p-3.5 sm:p-4 rounded-3xl border-2 transition-all cursor-pointer ${
                        isSelected
                          ? `${m.accent} shadow-md ring-2 ring-[#F39200]/30`
                          : "bg-white dark:bg-zinc-900 border-[#E5DFD3] dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700"
                      }`}
                    >
                      <span className="font-extrabold text-sm sm:text-base">{m.name}</span>
                      <span className="text-[10px] opacity-80 font-medium">{m.subtitle}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Panel for Yape / Plin */}
            {selectedMethod !== "efectivo" && (
              <div className="bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-800 rounded-3xl p-5 space-y-5 shadow-xs">
                {/* QR Section & Instructions */}
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 border-b border-[#E5DFD3] dark:border-zinc-800 pb-4">
                  {/* QR Image Box */}
                  <div className="flex flex-col items-center gap-2 shrink-0">
                    <div className="relative p-2.5 bg-white dark:bg-zinc-950 rounded-2xl border border-[#E5DFD3] dark:border-zinc-700 shadow-sm">
                      <span className="absolute -top-2 left-3 px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-[#F39200] text-white">
                        {selectedMethod}
                      </span>
                      <Image
                        src={selectedMethod === "yape" ? "/images/qr-yape.png" : "/images/qr-plin.png"}
                        alt={`QR ${selectedMethod}`}
                        width={140}
                        height={140}
                        className="rounded-xl object-contain"
                      />
                    </div>
                    <span className="text-xs font-black text-[#874800] dark:text-[#F39200]">
                      Monto: S/ {totalAmount.toFixed(2)}
                    </span>
                  </div>

                  {/* Text Header */}
                  <div className="space-y-1.5 text-center sm:text-left">
                    <h4 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                      Captura y Escaneo de Comprobante
                    </h4>
                    <p className="text-xs text-zinc-500 leading-relaxed">
                      Toma una foto al celular del cliente o selecciona la imagen recibida para extraer automáticamente la información del pago.
                    </p>
                  </div>
                </div>

                {/* Dotted Capture Container */}
                <div className="border-2 border-dashed border-[#F39200]/40 dark:border-[#F39200]/30 rounded-3xl p-5 bg-[#F8F5EE] dark:bg-zinc-900/60 space-y-4 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#F39200]/20 dark:bg-[#F39200]/30 text-[#874800] dark:text-[#F39200] flex items-center justify-center mx-auto shadow-xs">
                    <Camera className="w-6 h-6" />
                  </div>

                  <div>
                    <h5 className="font-extrabold text-xs text-zinc-900 dark:text-zinc-100">
                      Capturar Comprobante de {selectedMethod === "yape" ? "Yape" : "Plin"}
                    </h5>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      Asegúrate de que la pantalla muestre claramente el número de operación
                    </p>
                  </div>

                  {/* Voucher Preview if uploaded */}
                  {voucherPreview && (
                    <div className="p-3 bg-white dark:bg-zinc-900 rounded-2xl border border-[#059669] dark:border-emerald-800 flex items-center justify-between gap-3 text-left">
                      <div className="flex items-center gap-3 min-w-0">
                        <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0" />
                        <div className="truncate">
                          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                            {voucherName || "Comprobante.png"}
                          </p>
                          <p className="text-[10px] text-[#059669] font-semibold">
                            ✓ Imagen cargada correctamente
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setVoucherPreview(null)
                          setVoucherName("")
                        }}
                        className="text-zinc-400 hover:text-rose-600 p-1 cursor-pointer"
                        title="Eliminar imagen"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Capture Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <Button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="bg-[#F39200] hover:bg-[#D97706] text-white font-extrabold text-xs py-2.5 px-4 rounded-2xl gap-2 shadow-md shadow-[#F39200]/20 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Tomar Fotografía (Cámara)</span>
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="border-[#E5DFD3] hover:bg-[#ECE8DE] text-[#1A1A1A] dark:text-zinc-300 font-extrabold text-xs py-2.5 px-4 rounded-2xl gap-2 cursor-pointer"
                    >
                      <ImageIcon className="w-4 h-4" />
                      <span>Galería / Archivo</span>
                    </Button>
                  </div>
                </div>

                {/* Reference, Security Code & Operation Date Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Número de Operación / Referencia (Opcional)
                    </label>
                    <Input
                      type="text"
                      placeholder={selectedMethod === "plin" ? "Ej. 65078148 o 7B666E20AFEF" : "Ej. 19435083"}
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      className="bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2 border-[#E5DFD3]"
                    />
                  </div>

                  {selectedMethod === "yape" && (
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Código de Seguridad (Opcional)
                      </label>
                      <Input
                        type="text"
                        placeholder="Ej. 083"
                        value={securityCode}
                        onChange={(e) => setSecurityCode(e.target.value)}
                        className="bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2 font-mono font-bold border-[#E5DFD3]"
                      />
                    </div>
                  )}

                  <div className={`space-y-1 ${selectedMethod === "yape" ? "sm:col-span-2" : "sm:col-span-1"}`}>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Fecha / Hora de Operación (Opcional)
                    </label>
                    <Input
                      type="text"
                      placeholder="Ej. 30 Jul 2026 02:44 PM"
                      value={operationDate}
                      onChange={(e) => setOperationDate(e.target.value)}
                      className="bg-zinc-50 dark:bg-zinc-800/60 text-xs py-2 font-mono font-bold border-[#E5DFD3]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Panel for Efectivo */}
            {selectedMethod === "efectivo" && (
              <div className="bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-800 rounded-3xl p-5 space-y-4 shadow-xs">
                <div className="flex items-center gap-2 text-[#059669] dark:text-emerald-400 font-bold text-sm">
                  <Banknote className="w-5 h-5" />
                  <span>Pago en Efectivo</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Monto Recibido del Cliente (S/)
                    </label>
                    <Input
                      type="number"
                      step="0.50"
                      min="0"
                      placeholder={`Ej. ${(Math.ceil(totalAmount / 10) * 10).toFixed(2)}`}
                      value={receivedAmount}
                      onChange={(e) => setReceivedAmount(e.target.value)}
                      className="bg-zinc-50 dark:bg-zinc-800/60 text-base font-bold py-2 border-[#E5DFD3]"
                    />
                  </div>

                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-[#059669]/30 rounded-2xl flex flex-col justify-center">
                    <span className="text-[10px] uppercase font-black tracking-wider text-[#059669] dark:text-emerald-400">
                      Vuelto a Entregar
                    </span>
                    <span className="text-2xl font-black text-[#059669] dark:text-emerald-400">
                      S/ {cashChange.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Quick Bills Shortcuts */}
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  <span className="text-[11px] text-zinc-400 font-medium">Billetes rápidos:</span>
                  {[totalAmount, 20, 50, 100].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setReceivedAmount(amt.toFixed(2))}
                      className="px-3 py-1 bg-[#ECE8DE] dark:bg-zinc-800 hover:bg-[#E5DFD3] text-zinc-800 dark:text-zinc-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      S/ {amt.toFixed(2)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Confirmation Bar */}
        <div className="pt-4 border-t border-[#E5DFD3] dark:border-zinc-800 space-y-4">
          <label className="flex items-center gap-2.5 text-xs font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={shouldPrint}
              onChange={(e) => setShouldPrint(e.target.checked)}
              className="w-4 h-4 rounded-md accent-[#F39200] cursor-pointer"
            />
            <Printer className="w-4 h-4 text-[#874800] dark:text-[#F39200]" />
            <span>Imprimir comprobante al confirmar</span>
          </label>

          <Button
            type="button"
            onClick={handleConfirm}
            className="w-full py-4 bg-[#059669] hover:bg-[#047857] text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-lg shadow-[#059669]/30 gap-2 cursor-pointer transition-all active:scale-[0.99]"
          >
            <ShieldCheck className="w-5 h-5" />
            <span>Confirmar Pago y Liberar Mesa</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
