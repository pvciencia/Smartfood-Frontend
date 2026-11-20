"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft,
  Calendar,
  Clock,
  Printer,
  User,
  Hash,
  Lock,
  Receipt,
  Loader2,
  Table as TableIcon,
  ExternalLink,
  Layers,
  Sparkles,
  X,
  ChevronRight,
  CheckCircle2,
  ChevronLeft,
} from "lucide-react"
import { toast } from "sonner"
import { Table, TableHistoryItem } from "@/types/table"
import { useTables } from "@/app/dashboard/tables/useTables"
import { useAuth } from "@/app/auth/useAuth"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { printPaymentReceipt } from "../../utils/print-ticket"
import { DataTablePagination } from "@/components/ui/data-table-pagination"

export default function TableHistoryPage() {
  const params = useParams()
  const router = useRouter()
  const tableId = Number(params.id)

  const { token } = useAuth()
  const { tables, fetchData, fetchTableHistory } = useTables()

  const [period, setPeriod] = useState<"today" | "yesterday" | "week" | "all">("today")
  const [historyItems, setHistoryItems] = useState<TableHistoryItem[]>([])
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [selectedVoucherUrl, setSelectedVoucherUrl] = useState<string | null>(null)

  // Mobile responsiveness state: 'list' | 'detail'
  const [mobileActiveView, setMobileActiveView] = useState<"list" | "detail">("list")
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const table = tables.find((t) => t.id === tableId)

  useEffect(() => {
    if (token) {
      fetchData(token)
    }
  }, [token, fetchData])

  useEffect(() => {
    if (token && tableId) {
      loadHistory(period)
    }
  }, [token, tableId, period])

  const loadHistory = async (selectedPeriod: string) => {
    if (!token || !tableId) return
    setIsLoading(true)
    try {
      const items = await fetchTableHistory(token, tableId, selectedPeriod)
      setHistoryItems(items)
      if (items.length > 0) {
        setSelectedItemId(items[0].id)
      } else {
        setSelectedItemId(null)
      }
    } catch (err) {
      console.error("Error al cargar historial:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const selectedItem = historyItems.find((i) => i.id === selectedItemId)
  const totalPeriodAmount = historyItems.reduce((acc, item) => acc + item.totalAmount, 0)

  // Pagination Math
  const totalPages = Math.max(1, Math.ceil(historyItems.length / pageSize))
  const startIndex = (currentPage - 1) * pageSize
  const paginatedItems = historyItems.slice(startIndex, startIndex + pageSize)

  if (!table) {
    return (
      <div className="p-8 max-w-lg mx-auto text-center space-y-4 py-20">
        <div className="w-16 h-16 bg-zinc-100 dark:bg-zinc-800 rounded-full flex items-center justify-center mx-auto text-zinc-400">
          <TableIcon className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
          Mesa No Encontrada
        </h2>
        <p className="text-sm text-zinc-500">
          La mesa especificada no existe o fue removida.
        </p>
        <Link
          href="/dashboard/tables"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 rounded-xl text-xs font-semibold shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a Gestión de Mesas
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Top Breadcrumb Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/dashboard/tables")}
            className="p-2 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shadow-xs"
            title="Volver a Mesas"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-400">
              <Link href="/dashboard/tables" className="hover:text-[#F39200] transition-colors">
                Mesas
              </Link>
              <span>/</span>
              <span className="text-zinc-600 dark:text-zinc-300">Mesa {table.label}</span>
              <span>/</span>
              <span className="text-[#874800] dark:text-[#FDBA74] font-bold">Historial</span>
            </div>
            <h1 className="text-2xl font-black text-[#1A1A1A] dark:text-[#F8F5EE] tracking-tight mt-0.5">
              Historial de Ventas — Mesa {table.label}
            </h1>
          </div>
        </div>

        {/* Date Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto bg-[#ECE8DE] dark:bg-zinc-800/60 p-1.5 rounded-2xl shrink-0">
          {[
            { key: "today", label: "Hoy" },
            { key: "yesterday", label: "Ayer" },
            { key: "week", label: "Últimos 7 Días" },
            { key: "all", label: "Todos" },
          ].map((p) => (
            <button
              key={p.key}
              onClick={() => {
                setPeriod(p.key as any)
                setMobileActiveView("list")
              }}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                period === p.key
                  ? "bg-[#1A1A1A] text-white dark:bg-[#F8F5EE] dark:text-[#1A1A1A] shadow-sm"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Layout: Left Master List / Right Detail Panel */}
      {isLoading ? (
        <div className="text-center py-28 space-y-3">
          <Loader2 className="w-10 h-10 animate-spin text-[#F39200] mx-auto" />
          <p className="text-sm font-bold text-zinc-500">Cargando historial de la mesa...</p>
        </div>
      ) : historyItems.length === 0 ? (
        <div className="text-center py-24 bg-white dark:bg-zinc-900 border-2 border-dashed border-[#E5DFD3] dark:border-zinc-800 rounded-3xl space-y-4 max-w-xl mx-auto shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-[#F39200]/15 text-[#874800] dark:text-[#FDBA74] flex items-center justify-center mx-auto">
            <Receipt className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
              No hay ventas en este periodo
            </h3>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              No se registran atenciones cobradas para la Mesa {table.label} en la opción seleccionada ({period}).
            </p>
          </div>
          <Button
            onClick={() => setPeriod("all")}
            variant="outline"
            className="rounded-xl text-xs font-bold border-[#E5DFD3] dark:border-zinc-800 text-[#874800] dark:text-[#FDBA74] cursor-pointer"
          >
            Ver Todo el Historial
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT PANEL: Master Sales List */}
          <div
            className={`lg:col-span-5 bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-800 rounded-3xl p-5 shadow-xs space-y-4 ${
              mobileActiveView === "detail" ? "hidden lg:block" : "block"
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#E5DFD3] dark:border-zinc-800 pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                  Mesa {table.label} — Atenciones Pasadas
                </h3>
                <p className="text-xs text-zinc-500 font-medium mt-0.5">
                  {historyItems.length} {historyItems.length === 1 ? "atención" : "atenciones"} ·{" "}
                  <strong className="text-[#874800] dark:text-[#FDBA74]">
                    S/ {totalPeriodAmount.toFixed(2)} total
                  </strong>
                </p>
              </div>
              <Badge variant="secondary" className="text-[11px] font-extrabold bg-[#F39200]/15 text-[#874800] dark:bg-[#F39200]/20 dark:text-[#FDBA74] uppercase">
                {period}
              </Badge>
            </div>

            {/* List of Sale Cards */}
            <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
              {paginatedItems.map((item) => {
                const closedDate = new Date(item.closedAt)
                const formattedTime = closedDate.toLocaleTimeString("es-PE", {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })
                const formattedDate = closedDate.toLocaleDateString("es-PE", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                })

                const methodStr = (item.payment?.method || "EFECTIVO").toUpperCase()
                const isYape = methodStr.includes("YAPE")
                const isPlin = methodStr.includes("PLIN")
                const isSelected = selectedItemId === item.id

                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelectedItemId(item.id)
                      setMobileActiveView("detail")
                    }}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer relative ${
                      isSelected
                        ? "bg-[#F39200]/10 border-[#F39200] shadow-sm"
                        : "bg-white dark:bg-zinc-900 border-[#E5DFD3] dark:border-zinc-800 hover:border-[#F39200]/60"
                    }`}
                  >
                    {/* Top Row: Time & Amount */}
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-zinc-400" />
                        {formattedTime}
                      </span>
                      <span className="font-black text-base text-[#874800] dark:text-[#FDBA74]">
                        S/ {item.totalAmount.toFixed(2)}
                      </span>
                    </div>

                    {/* Bottom Row: Waiter, Date & Payment Method */}
                    <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-[#E5DFD3] dark:border-zinc-800/80 text-xs">
                      <div className="flex items-center gap-2 text-zinc-500 font-medium truncate">
                        <span>{item.waiterName}</span>
                        <span>·</span>
                        <span>{formattedDate}</span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.isGrouped && (
                          <Badge variant="secondary" className="text-[10px] py-0 bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-extrabold">
                            <Layers className="w-3 h-3 mr-0.5" />
                            Agrupada
                          </Badge>
                        )}
                        {item.payments && item.payments.length > 1 ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-[#874800] text-white">
                            Dividido ({item.payments.length})
                          </span>
                        ) : (
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              isYape
                                ? "bg-[#F39200] text-white"
                                : isPlin
                                ? "bg-cyan-600 text-white"
                                : "bg-[#059669] text-white"
                            }`}
                          >
                            {isYape ? "Yape" : isPlin ? "Plin" : "Efectivo"}
                          </span>
                        )}
                        <ChevronRight className="w-4 h-4 text-zinc-400 lg:hidden ml-1" />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* DataTable Pagination */}
            <DataTablePagination
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={pageSize}
              totalItems={historyItems.length}
              onPageChange={(page) => setCurrentPage(page)}
              onPageSizeChange={(size) => setPageSize(size)}
              pageSizeOptions={[10, 20, 30]}
            />
          </div>

          {/* RIGHT PANEL: Detailed Selected Order View */}
          <div
            className={`lg:col-span-7 space-y-5 ${
              mobileActiveView === "list" ? "hidden lg:block" : "block"
            }`}
          >
            {/* Mobile Back Button to Return to List */}
            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => setMobileActiveView("list")}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#ECE8DE] dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-bold transition-all mb-2 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Volver a la lista de atenciones</span>
              </button>
            </div>

            {selectedItem ? (
              <div className="bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-800 rounded-3xl p-6 shadow-xs space-y-6">
                {/* 1. Header Details: Time, Date & Waiter */}
                <div className="space-y-2 border-b border-[#E5DFD3] dark:border-zinc-800 pb-4">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                    ATENCIÓN SELECCIONADA
                  </span>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h2 className="text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
                      {new Date(selectedItem.closedAt).toLocaleTimeString("es-PE", {
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      })}{" "}
                      ·{" "}
                      {new Date(selectedItem.closedAt).toLocaleDateString("es-PE", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </h2>

                    {selectedItem.isGrouped && (
                      <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 font-extrabold text-xs py-1 gap-1">
                        <Layers className="w-3.5 h-3.5" />
                        <span>Venta Agrupada</span>
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs font-semibold text-zinc-500 pt-0.5">
                    <span>Mozo: <strong className="text-zinc-800 dark:text-zinc-200">{selectedItem.waiterName}</strong></span>
                    <span>·</span>
                    <span>Cajero: <strong className="text-zinc-800 dark:text-zinc-200">{selectedItem.cashierName}</strong></span>
                  </div>
                </div>

                {/* 2. Consumo Table Card */}
                <div className="bg-[#FAF8F3] dark:bg-zinc-800/30 border border-[#E5DFD3] dark:border-zinc-800 rounded-2xl p-5 space-y-4">
                  <div className="space-y-3 divide-y divide-zinc-100 dark:divide-zinc-800/60">
                    {selectedItem.lines.map((line) => (
                      <div key={line.id} className="pt-3 first:pt-0 flex items-center justify-between text-sm">
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-[#F39200]/15 text-[#874800] dark:text-[#FDBA74] font-black flex items-center justify-center text-xs shrink-0">
                            {line.quantity}x
                          </span>
                          <div>
                            <span className="font-bold text-zinc-900 dark:text-zinc-100">
                              {line.productName}
                            </span>
                            {line.notes && (
                              <span className="text-xs text-zinc-400 block font-normal">
                                Nota: {line.notes}
                              </span>
                            )}
                          </div>
                        </div>

                        <span className="font-black text-zinc-900 dark:text-zinc-100">
                          S/ {line.subtotal.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-[#E5DFD3] dark:border-zinc-700 flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-zinc-400">
                      TOTAL
                    </span>
                    <span className="text-3xl font-black text-[#874800] dark:text-[#FDBA74] tracking-tight">
                      S/ {selectedItem.totalAmount.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* 3. Pago & Metadatos Card */}
                <div className="bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-800 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 block">
                      {selectedItem.payments && selectedItem.payments.length > 1
                        ? `DETALLE DE PAGOS (${selectedItem.payments.length} MÉTODOS)`
                        : "PAGO"}
                    </span>
                    <Badge
                      className={`font-black text-xs px-3 py-1 uppercase rounded-xl ${
                        selectedItem.payments && selectedItem.payments.length > 1
                          ? "bg-amber-600 text-white"
                          : (selectedItem.payment?.method || "").toUpperCase().includes("YAPE")
                          ? "bg-[#F39200] text-white"
                          : (selectedItem.payment?.method || "").toUpperCase().includes("PLIN")
                          ? "bg-cyan-600 text-white"
                          : "bg-[#059669] text-white"
                      }`}
                    >
                      {selectedItem.payments && selectedItem.payments.length > 1
                        ? "Dividido 🔀"
                        : (selectedItem.payment?.method || "").toUpperCase().includes("YAPE")
                        ? "Yape 🟠"
                        : (selectedItem.payment?.method || "").toUpperCase().includes("PLIN")
                        ? "Plin 🔵"
                        : "Efectivo 🟢"}
                    </Badge>
                  </div>

                  {/* Multiple Payments Breakdown */}
                  {selectedItem.payments && selectedItem.payments.length > 1 ? (
                    <div className="space-y-2.5 pt-1">
                      {selectedItem.payments.map((p, idx) => {
                        const pMethodUpper = String(p.method).toUpperCase()
                        const isPCash = pMethodUpper.includes("EFECTIVO") || pMethodUpper.includes("CASH")

                        return (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-[#FAF8F3] dark:bg-zinc-800/60 border border-[#E5DFD3] dark:border-zinc-700/60 space-y-1 text-xs"
                          >
                            <div className="flex justify-between items-center">
                              <div className="flex items-center gap-1.5 font-extrabold text-zinc-900 dark:text-zinc-100">
                                <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#F39200]/15 text-[#874800] dark:text-[#FDBA74]">
                                  Pago #{idx + 1}
                                </span>
                                <span>{pMethodUpper}</span>
                              </div>
                              <span className="font-black text-[#874800] dark:text-[#FDBA74] text-sm">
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
                    /* Single Payment info */
                    <>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                            {(selectedItem.payment?.method || "Efectivo").toUpperCase()}
                          </span>
                        </div>

                        <div className="text-right">
                          <span className="text-xs font-bold text-zinc-500 block">
                            Recibido S/ {(selectedItem.payment?.receivedAmount || selectedItem.totalAmount).toFixed(2)}
                          </span>
                          {selectedItem.payment?.changeAmount !== undefined && selectedItem.payment.changeAmount > 0 && (
                            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 block">
                              Vuelto entregado: S/ {selectedItem.payment.changeAmount.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Operational Reference & Security Code */}
                      {(selectedItem.payment?.reference || selectedItem.payment?.securityCode) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          {selectedItem.payment?.reference && (
                            <div className="p-3 bg-[#FAF8F3] dark:bg-zinc-800/60 rounded-xl flex items-center gap-2 text-xs">
                              <Hash className="w-4 h-4 text-[#F39200] shrink-0" />
                              <div>
                                <span className="text-[10px] text-zinc-400 block font-semibold">Nro. de Operación</span>
                                <span className="font-mono font-black text-zinc-900 dark:text-zinc-100">
                                  {selectedItem.payment.reference}
                                </span>
                              </div>
                            </div>
                          )}

                          {selectedItem.payment?.securityCode && (
                            <div className="p-3 bg-[#FAF8F3] dark:bg-zinc-800/60 rounded-xl flex items-center gap-2 text-xs">
                              <Lock className="w-4 h-4 text-[#F39200] shrink-0" />
                              <div>
                                <span className="text-[10px] text-zinc-400 block font-semibold">Código de Seguridad</span>
                                <span className="font-mono font-black text-zinc-900 dark:text-zinc-100">
                                  {selectedItem.payment.securityCode}
                                </span>
                              </div>
                            </div>
                          )}
                          {selectedItem.payment?.operationDate && (
                            <div className="p-3 bg-[#FAF8F3] dark:bg-zinc-800/60 rounded-xl flex items-center gap-2 text-xs col-span-2">
                              <Calendar className="w-4 h-4 text-[#F39200] shrink-0" />
                              <div>
                                <span className="text-[10px] text-zinc-400 block font-semibold">Fecha / Hora de Operación</span>
                                <span className="font-mono font-black text-zinc-900 dark:text-zinc-100">
                                  {selectedItem.payment.operationDate}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* 4. Action Button: Reimprimir Comprobante */}
                <div className="pt-2">
                  <Button
                    onClick={() => printPaymentReceipt({
                      tableLabel: table.label,
                      customerName: (selectedItem as any).customerName || (selectedItem as any).customer?.name,
                      customerDni: (selectedItem as any).customerDni || (selectedItem as any).customer?.dni,
                      closedAt: selectedItem.closedAt,
                      totalAmount: selectedItem.totalAmount,
                      waiterName: selectedItem.waiterName,
                      cashierName: selectedItem.cashierName,
                      payment: selectedItem.payment,
                      payments: selectedItem.payments ? selectedItem.payments.map((p) => ({
                        method: String(p.method),
                        amount: p.amount,
                        receivedAmount: p.receivedAmount,
                        changeAmount: p.changeAmount,
                        reference: p.reference,
                        securityCode: p.securityCode,
                        operationDate: p.operationDate,
                      })) : undefined,
                      lines: selectedItem.lines,
                    })}
                    className="w-full bg-[#1A1A1A] hover:bg-[#2E2E2E] text-white font-extrabold text-sm py-3.5 rounded-2xl gap-2 shadow-lg shadow-black/10 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Reimprimir comprobante de pago</span>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-24 bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-800 rounded-3xl p-8 space-y-2">
                <p className="text-sm font-semibold text-zinc-500">
                  Selecciona una atención de la lista para ver sus detalles completos.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
