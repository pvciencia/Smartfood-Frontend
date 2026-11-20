"use client"

import React, { useEffect, useState, useMemo } from "react"
import {
  BarChart3,
  Users,
  Download,
  Calendar,
  RefreshCw,
  TrendingUp,
  CreditCard,
  UserCheck,
  Award,
  Search,
  RotateCcw,
  Receipt,
  Eye,
  Printer,
  ChevronRight,
  Sparkles,
  ShoppingBag,
  Clock,
  Layers,
} from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/app/auth/useAuth"
import { useTables } from "@/app/dashboard/tables/useTables"
import { ClosedComanda } from "@/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { TransactionList } from "@/app/dashboard/box/components/transaction-list"
import { TransactionDetailModal } from "@/app/dashboard/box/components/transaction-detail-modal"
import { ResetBoxModal } from "@/app/dashboard/box/components/reset-box-modal"
import { printThermalReceipt } from "@/app/dashboard/box/utils/print-thermal-receipt"
import { getClosedComandasApi, resetBoxApi } from "@/app/dashboard/box/api"
import {
  getCustomersReportApi,
  getSalesReportApi,
  downloadCustomersPdf,
  downloadSalesPdf,
  CustomerReportResponse,
  SalesReportResponse,
} from "./api"

type ReportTab = "sales" | "customers"
type PeriodPreset = "today" | "week" | "month" | "custom"

export default function ReportsPage() {
  const { token } = useAuth()
  const { closedComandas: localClosedComandas, clearClosedComandas } = useTables()

  const [activeTab, setActiveTab] = useState<ReportTab>("sales")
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>("week")

  // Date Range state (ISO yyyy-MM-dd)
  const todayStr = new Date().toISOString().slice(0, 10)
  const weekAgoStr = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)
  const monthAgoStr = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)

  const [fromDate, setFromDate] = useState<string>(weekAgoStr)
  const [toDate, setToDate] = useState<string>(todayStr)

  // Report Data States
  const [salesReport, setSalesReport] = useState<SalesReportResponse | null>(null)
  const [customersReport, setCustomersReport] = useState<CustomerReportResponse | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [isExporting, setIsExporting] = useState<boolean>(false)

  // Box & Transactions Integration
  const [remoteComandas, setRemoteComandas] = useState<ClosedComanda[]>([])
  const [methodFilter, setMethodFilter] = useState<string>("todos")
  const [searchTx, setSearchTx] = useState<string>("")
  const [customerSearch, setCustomerSearch] = useState<string>("")
  const [viewingReceipt, setViewingReceipt] = useState<ClosedComanda | null>(null)
  const [isResetModalOpen, setIsResetModalOpen] = useState<boolean>(false)
  const [isResetting, setIsResetting] = useState<boolean>(false)

  // Handle Preset Changes
  const handlePresetSelect = (preset: PeriodPreset) => {
    setPeriodPreset(preset)
    const now = new Date().toISOString().slice(0, 10)
    setToDate(now)

    if (preset === "today") {
      setFromDate(now)
    } else if (preset === "week") {
      setFromDate(new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10))
    } else if (preset === "month") {
      setFromDate(new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10))
    }
  }

  // Fetch Reports and Comandas
  const loadReports = async () => {
    if (!token) return
    setIsLoading(true)

    try {
      const [salesRes, custRes, comandasRes] = await Promise.all([
        getSalesReportApi(token, fromDate, toDate),
        getCustomersReportApi(token, fromDate, toDate),
        getClosedComandasApi(token),
      ])

      setSalesReport(salesRes)
      setCustomersReport(custRes)

      const mapped: ClosedComanda[] = comandasRes.map((c: any) => ({
        id: c.id,
        tableId: c.tableId,
        tableLabel: c.tableLabel,
        floorName: c.floorName,
        waiter: c.waiter,
        cashierName: c.cashierName,
        customerName: c.customerName,
        customerDni: c.customerDni,
        isGrouped: c.isGrouped,
        lines: c.lines.map((l: any) => ({
          id: l.id,
          productId: l.productId,
          name: l.name,
          price: l.price,
          qty: l.qty,
          notes: l.notes || "",
        })),
        total: c.total,
        closedAt: new Date(c.closedAt),
        payment: c.payment
          ? {
              method: (c.payment.method === "cash" ? "efectivo" : c.payment.method) as any,
              reference: c.payment.reference,
              securityCode: c.payment.securityCode,
              operationDate: c.payment.operationDate,
              received: c.payment.receivedAmount ?? c.payment.amount,
              change: c.payment.changeAmount ?? 0,
            }
          : undefined,
      }))
      setRemoteComandas(mapped)
    } catch (err: any) {
      console.error("Error cargando reportes:", err)
      toast.error("Error al cargar los datos del reporte")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadReports()
  }, [token, fromDate, toDate])

  // PDF Export Handlers
  const handleExportSalesPdf = async () => {
    if (!token) {
      toast.error("Debes iniciar sesión para exportar reportes")
      return
    }
    setIsExporting(true)
    const toastId = toast.loading("Generando Reporte de Ventas en PDF...")
    try {
      await downloadSalesPdf(token, fromDate, toDate)
      toast.success("Reporte de Ventas descargado exitosamente", { id: toastId })
    } catch (err: any) {
      toast.error(err.message || "Error al generar el PDF de ventas", { id: toastId })
    } finally {
      setIsExporting(false)
    }
  }

  const handleExportCustomersPdf = async () => {
    if (!token) {
      toast.error("Debes iniciar sesión para exportar reportes")
      return
    }
    setIsExporting(true)
    const toastId = toast.loading("Generando Reporte de Clientes en PDF...")
    try {
      await downloadCustomersPdf(token, fromDate, toDate)
      toast.success("Reporte de Clientes descargado exitosamente", { id: toastId })
    } catch (err: any) {
      toast.error(err.message || "Error al generar el PDF de clientes", { id: toastId })
    } finally {
      setIsExporting(false)
    }
  }

  // Reset Box Handler
  const handleResetBox = async () => {
    if (!token) return
    setIsResetting(true)
    try {
      await resetBoxApi(token)
      clearClosedComandas()
      setRemoteComandas([])
      setIsResetModalOpen(false)
      toast.success("Caja cerrada y archivada exitosamente. Turno reiniciado.")
      loadReports()
    } catch (error: any) {
      toast.error(error.message || "Error al resetear la caja")
    } finally {
      setIsResetting(false)
    }
  }

  // Filtered Closed Comandas for Transaction List
  const allComandas = [...remoteComandas, ...localClosedComandas]
  const sortedComandas = [...allComandas].sort((a, b) => {
    const tA = a.closedAt instanceof Date ? a.closedAt.getTime() : new Date(a.closedAt).getTime()
    const tB = b.closedAt instanceof Date ? b.closedAt.getTime() : new Date(b.closedAt).getTime()
    return tB - tA
  })

  const filteredComandas = sortedComandas.filter((c) => {
    if (methodFilter !== "todos" && c.payment?.method !== methodFilter) return false
    if (searchTx.trim()) {
      const q = searchTx.toLowerCase()
      const matchLabel = c.tableLabel.toLowerCase().includes(q)
      const matchWaiter = c.waiter.toLowerCase().includes(q)
      const matchCust = (c.customerName || "").toLowerCase().includes(q)
      const matchDni = (c.customerDni || "").toLowerCase().includes(q)
      if (!matchLabel && !matchWaiter && !matchCust && !matchDni) return false
    }
    return true
  })

  const handleReprintReceipt = (comanda: ClosedComanda) => {
    printThermalReceipt(
      comanda.lines,
      comanda.total,
      comanda.tableLabel,
      comanda.floorName,
      comanda.waiter,
      comanda.payment,
      new Date(comanda.closedAt)
    )
  }

  // Filtered customer details
  const filteredCustomerDetails = useMemo(() => {
    if (!customersReport) return []
    if (!customerSearch.trim()) return customersReport.details
    const q = customerSearch.toLowerCase()
    return customersReport.details.filter(
      (d) =>
        d.customerName.toLowerCase().includes(q) ||
        d.customerDni.toLowerCase().includes(q) ||
        d.serviceOrTable.toLowerCase().includes(q)
    )
  }, [customersReport, customerSearch])

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Header & Date Presets */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-800 dark:text-amber-300 mb-1.5">
            <Sparkles className="w-3 h-3 text-[#F39200]" />
            Auditoría Oficial y Reportes
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
            Módulo de Reportes
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5 font-medium">
            Métricas de ventas, cuadre de caja y comportamiento de clientes con exportación en PDF.
          </p>
        </div>

        {/* Date Filter Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full lg:w-auto">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Preset Buttons */}
            <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 p-1 rounded-2xl gap-0.5 sm:gap-1 border border-zinc-200/60 dark:border-zinc-700/60 flex-1 sm:flex-initial overflow-x-auto scrollbar-none">
              <button
                onClick={() => handlePresetSelect("today")}
                className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  periodPreset === "today"
                    ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                Hoy
              </button>
              <button
                onClick={() => handlePresetSelect("week")}
                className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  periodPreset === "week"
                    ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                Últimos 7 días
              </button>
              <button
                onClick={() => handlePresetSelect("month")}
                className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  periodPreset === "month"
                    ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                30 días
              </button>
              <button
                onClick={() => setPeriodPreset("custom")}
                className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  periodPreset === "custom"
                    ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                }`}
              >
                Personalizado
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={loadReports}
              disabled={isLoading}
              className="h-9 w-9 sm:w-auto p-0 sm:px-3 shrink-0 gap-1.5 text-xs font-bold rounded-xl cursor-pointer"
              title="Actualizar datos"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-[#F39200]" : ""}`} />
              <span className="hidden sm:inline">Actualizar</span>
            </Button>
          </div>

          {/* Custom Date Pickers */}
          {periodPreset === "custom" && (
            <div className="flex items-center gap-1.5 text-xs font-medium w-full sm:w-auto">
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-9 flex-1 sm:w-36 text-xs font-semibold"
              />
              <span className="text-zinc-400">a</span>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-9 flex-1 sm:w-36 text-xs font-semibold"
              />
            </div>
          )}
        </div>
      </div>

      {/* Main Tabs Navigation (Segmented Switcher) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <div className="grid grid-cols-2 p-1 bg-zinc-100 dark:bg-zinc-800/80 rounded-2xl w-full sm:w-auto sm:flex sm:items-center gap-1">
          <button
            onClick={() => setActiveTab("sales")}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === "sales"
                ? "bg-[#1A1A1A] text-white dark:bg-[#F8F5EE] dark:text-[#1A1A1A] shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
            }`}
          >
            <TrendingUp className="w-4 h-4 shrink-0" />
            <span>Ventas y Caja</span>
          </button>
          <button
            onClick={() => setActiveTab("customers")}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === "customers"
                ? "bg-[#1A1A1A] text-white dark:bg-[#F8F5EE] dark:text-[#1A1A1A] shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>Reporte de Clientes</span>
          </button>
        </div>

        {/* Dynamic Action Buttons according to active tab */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          {activeTab === "sales" ? (
            <>
              <Button
                onClick={handleExportSalesPdf}
                disabled={isExporting || isLoading}
                className="flex-1 sm:flex-none bg-[#F39200] hover:bg-[#D97706] text-white font-extrabold text-xs shadow-md shadow-[#F39200]/25 gap-2 rounded-xl h-10 px-4 cursor-pointer whitespace-nowrap justify-center"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Exportar PDF Ventas</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => setIsResetModalOpen(true)}
                className="border-zinc-300 dark:border-zinc-700 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 text-xs font-bold rounded-xl gap-1.5 h-10 px-3.5 shrink-0 cursor-pointer"
                title="Cierre de Caja"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Cierre de Caja</span>
              </Button>
            </>
          ) : (
            <Button
              onClick={handleExportCustomersPdf}
              disabled={isExporting || isLoading}
              className="w-full sm:w-auto bg-[#F39200] hover:bg-[#D97706] text-white font-extrabold text-xs shadow-md shadow-[#F39200]/25 gap-2 rounded-xl h-10 px-4 cursor-pointer whitespace-nowrap justify-center"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Exportar PDF Clientes</span>
            </Button>
          )}
        </div>
      </div>

      {/* TAB 1: VENTAS Y CAJA */}
      {activeTab === "sales" && (
        <div className="space-y-6 animate-in fade-in-50 duration-200">
          {/* 4 Summary KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Card className="p-3.5 sm:p-5 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-bold text-zinc-400 uppercase tracking-wider block truncate">
                Total Pedidos / Ventas
              </span>
              <p className="text-xl sm:text-2xl lg:text-3xl font-black text-zinc-900 dark:text-zinc-100 mt-1">
                {salesReport?.summary.totalSales ?? 0}
              </p>
              <span className="text-[10px] sm:text-[11px] text-zinc-500 mt-1 block truncate">
                en el periodo seleccionado
              </span>
            </Card>

            <Card className="p-3.5 sm:p-5 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-bold text-zinc-400 uppercase tracking-wider block truncate">
                Finalizadas / Cobradas
              </span>
              <p className="text-xl sm:text-2xl lg:text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {salesReport?.summary.finalizedCount ?? 0}
              </p>
              <span className="text-[10px] sm:text-[11px] text-zinc-500 mt-1 block truncate">
                {salesReport?.summary.finalizedPercent ?? "0%"} del total
              </span>
            </Card>

            <Card className="p-3.5 sm:p-5 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-bold text-zinc-400 uppercase tracking-wider block truncate">
                Canceladas
              </span>
              <p className="text-xl sm:text-2xl lg:text-3xl font-black text-rose-600 dark:text-rose-400 mt-1">
                {salesReport?.summary.cancelledCount ?? 0}
              </p>
              <span className="text-[10px] sm:text-[11px] text-zinc-500 mt-1 block truncate">
                {salesReport?.summary.cancelledPercent ?? "0%"} del total
              </span>
            </Card>

            <Card className="p-3.5 sm:p-5 border-[#F39200]/30 bg-amber-50/50 dark:bg-amber-950/20 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-bold text-[#874800] dark:text-[#FDBA74] uppercase tracking-wider block truncate">
                Ingresos Totales
              </span>
              <p className="text-xl sm:text-2xl lg:text-3xl font-black text-zinc-900 dark:text-zinc-100 mt-1">
                S/ {(salesReport?.summary.totalRevenue ?? 0).toFixed(2)}
              </p>
              <span className="text-[10px] sm:text-[11px] text-zinc-500 mt-1 block truncate">
                ticket prom. S/ {(salesReport?.summary.averageTicket ?? 0).toFixed(2)}
              </span>
            </Card>
          </div>

          {/* Breakdown Grid: Métodos de Pago & Mozos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Ventas por Método de Pago */}
            <Card className="p-5 border-zinc-200 dark:border-zinc-800 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#F39200]" />
                  <h3 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                    Ventas por Método de Pago
                  </h3>
                </div>
                <span className="text-[11px] font-bold text-zinc-400">Efectivo / Yape / Plin</span>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {(salesReport?.salesByMethodOrStatus || []).map((m) => (
                  <div key={m.name} className="py-2.5 flex items-center justify-between text-xs">
                    <span className="font-bold text-zinc-800 dark:text-zinc-200">{m.name}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-zinc-500 text-[11px] font-medium">{m.count} transacciones</span>
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-100 text-sm">
                        S/ {m.total.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Ventas por Mozo */}
            <Card className="p-5 border-zinc-200 dark:border-zinc-800 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#F39200]" />
                  <h3 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                    Desempeño de Mozos
                  </h3>
                </div>
                <span className="text-[11px] font-bold text-zinc-400">Atención y Cobros</span>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {(salesReport?.salesByWaiter || []).length === 0 ? (
                  <p className="text-xs text-zinc-400 italic py-4 text-center">
                    Sin actividad de mozos en el periodo
                  </p>
                ) : (
                  (salesReport?.salesByWaiter || []).map((w) => (
                    <div key={w.waiterName} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-zinc-800 dark:text-zinc-200 block">
                          {w.waiterName}
                        </span>
                        <span className="text-[10px] text-zinc-400">
                          {w.ordersCount} pedidos ({w.finalizedCount} finalizadas)
                        </span>
                      </div>
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-100 text-sm">
                        S/ {w.totalRevenue.toFixed(2)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Comandas Cerradas / Registro de Transacciones */}
          <div className="space-y-4 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-black text-base text-zinc-900 dark:text-zinc-100">
                  Comandas Cerradas en Caja
                </h3>
                <p className="text-xs text-zinc-500 font-medium">
                  Auditoría completa de comandas cobradas con detalle de cliente y reimpresión.
                </p>
              </div>

              {/* Filters */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-zinc-400" />
                  <Input
                    placeholder="Buscar mesa, mozo o cliente..."
                    value={searchTx}
                    onChange={(e) => setSearchTx(e.target.value)}
                    className="h-9 pl-9 text-xs w-full font-medium"
                  />
                </div>
                <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-xl text-xs font-bold justify-between sm:justify-start overflow-x-auto scrollbar-none">
                  {["todos", "efectivo", "yape", "plin"].map((m) => (
                    <button
                      key={m}
                      onClick={() => setMethodFilter(m)}
                      className={`px-2.5 py-1 rounded-lg capitalize transition-colors flex-1 sm:flex-none text-center cursor-pointer ${
                        methodFilter === m
                          ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-2xs"
                          : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <TransactionList
              history={filteredComandas}
              onViewReceipt={(c) => setViewingReceipt(c)}
              onReprint={handleReprintReceipt}
            />
          </div>
        </div>
      )}

      {/* TAB 2: CLIENTES */}
      {activeTab === "customers" && (
        <div className="space-y-6 animate-in fade-in-50 duration-200">
          {/* 4 KPI Cards matching clientes.pdf */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Card className="p-3.5 sm:p-5 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-bold text-zinc-400 uppercase tracking-wider block truncate">
                Clientes Únicos
              </span>
              <p className="text-xl sm:text-2xl lg:text-3xl font-black text-zinc-900 dark:text-zinc-100 mt-1">
                {customersReport?.summary.uniqueCustomers ?? 0}
              </p>
              <span className="text-[10px] sm:text-[11px] text-zinc-500 mt-1 block truncate">
                atendidos en el periodo
              </span>
            </Card>

            <Card className="p-3.5 sm:p-5 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-bold text-zinc-400 uppercase tracking-wider block truncate">
                Visitas / Pedidos
              </span>
              <p className="text-xl sm:text-2xl lg:text-3xl font-black text-zinc-900 dark:text-zinc-100 mt-1">
                {customersReport?.summary.totalVisits ?? 0}
              </p>
              <span className="text-[10px] sm:text-[11px] text-zinc-500 mt-1 block truncate">
                {customersReport?.summary.visitsPerCustomer ?? "0.0"} por cliente
              </span>
            </Card>

            <Card className="p-3.5 sm:p-5 border-[#F39200]/30 bg-amber-50/50 dark:bg-amber-950/20 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-bold text-[#874800] dark:text-[#FDBA74] uppercase tracking-wider block truncate">
                Gasto Total
              </span>
              <p className="text-xl sm:text-2xl lg:text-3xl font-black text-zinc-900 dark:text-zinc-100 mt-1">
                S/ {(customersReport?.summary.totalSpent ?? 0).toFixed(2)}
              </p>
              <span className="text-[10px] sm:text-[11px] text-zinc-500 mt-1 block truncate">
                pedidos finalizados
              </span>
            </Card>

            <Card className="p-3.5 sm:p-5 border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-bold text-zinc-400 uppercase tracking-wider block truncate">
                Cliente Más Frecuente
              </span>
              <p
                className="text-base sm:text-xl lg:text-2xl font-black text-zinc-900 dark:text-zinc-100 mt-1 truncate"
                title={customersReport?.summary.mostFrequentCustomer.name || "Sin datos"}
              >
                {customersReport?.summary.mostFrequentCustomer.name || "Sin datos"}
              </p>
              <span className="text-[10px] sm:text-[11px] text-zinc-500 mt-1 block truncate">
                {customersReport?.summary.mostFrequentCustomer.visits ?? 0} visitas
              </span>
            </Card>
          </div>

          {/* TOP 10 CLIENTES POR GASTO */}
          <Card className="p-4 sm:p-5 border-zinc-200 dark:border-zinc-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-[#F39200]" />
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-zinc-900 dark:text-zinc-100">
                    TOP 10 CLIENTES POR GASTO
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Ranking de fidelidad de clientes con mayor consumo acumulado en el periodo.
                  </p>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
              <table className="w-full text-xs text-left min-w-[500px]">
                <thead className="bg-[#1A1A1A] text-[#F39200] font-black uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-2.5 px-3 sm:px-4 rounded-l-xl whitespace-nowrap">#</th>
                    <th className="py-2.5 px-3 sm:px-4">Cliente</th>
                    <th className="py-2.5 px-3 sm:px-4 whitespace-nowrap">DNI / RUC</th>
                    <th className="py-2.5 px-3 sm:px-4 text-center whitespace-nowrap">Visitas</th>
                    <th className="py-2.5 px-3 sm:px-4 text-right rounded-r-xl whitespace-nowrap">Gasto Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 font-medium">
                  {(customersReport?.topCustomers || []).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-zinc-400 italic">
                        No se registraron consumos de clientes en este periodo
                      </td>
                    </tr>
                  ) : (
                    (customersReport?.topCustomers || []).slice(0, 10).map((c, idx) => (
                      <tr
                        key={c.dni || c.name}
                        className="hover:bg-amber-50/50 dark:hover:bg-zinc-800/40 transition-colors"
                      >
                        <td className="py-3 px-3 sm:px-4 font-black text-zinc-400 whitespace-nowrap">#{idx + 1}</td>
                        <td className="py-3 px-3 sm:px-4 font-bold text-zinc-900 dark:text-zinc-100">
                          {c.name}
                        </td>
                        <td className="py-3 px-3 sm:px-4 text-zinc-500 whitespace-nowrap">{c.dni || "Sin DNI"}</td>
                        <td className="py-3 px-3 sm:px-4 text-center font-bold text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                          {c.visits}
                        </td>
                        <td className="py-3 px-3 sm:px-4 text-right font-black text-sm text-[#874800] dark:text-[#F39200] whitespace-nowrap">
                          S/ {c.totalSpent.toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* DETALLE COMPLETO DE CONSUMOS */}
          <Card className="p-4 sm:p-5 border-zinc-200 dark:border-zinc-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-zinc-900 dark:text-zinc-100">
                  DETALLE DE ATENCIONES A CLIENTES
                </h3>
                <p className="text-xs text-zinc-500">
                  Registro cronológico detallado de mesas y comandas asignadas a cada cliente.
                </p>
              </div>

              <div className="relative w-full sm:w-60">
                <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-zinc-400" />
                <Input
                  placeholder="Buscar por cliente o DNI..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className="h-9 pl-9 text-xs w-full font-medium"
                />
              </div>
            </div>

            <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
              <table className="w-full text-xs text-left min-w-[600px]">
                <thead className="bg-[#1A1A1A] text-[#F39200] font-black uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-2.5 px-3 sm:px-4 rounded-l-xl">Cliente</th>
                    <th className="py-2.5 px-3 sm:px-4 whitespace-nowrap">DNI / RUC</th>
                    <th className="py-2.5 px-3 sm:px-4 text-center whitespace-nowrap">Fecha</th>
                    <th className="py-2.5 px-3 sm:px-4 whitespace-nowrap">Mesa / Consumo</th>
                    <th className="py-2.5 px-3 sm:px-4 text-center whitespace-nowrap">Estado</th>
                    <th className="py-2.5 px-3 sm:px-4 text-right rounded-r-xl whitespace-nowrap">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 font-medium">
                  {filteredCustomerDetails.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-zinc-400 italic">
                        No hay registros que coincidan con la búsqueda
                      </td>
                    </tr>
                  ) : (
                    filteredCustomerDetails.map((item, idx) => (
                      <tr
                        key={item.id || idx}
                        className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                      >
                        <td className="py-3 px-3 sm:px-4 font-bold text-zinc-900 dark:text-zinc-100">
                          {item.customerName}
                        </td>
                        <td className="py-3 px-3 sm:px-4 text-zinc-500 whitespace-nowrap">{item.customerDni || "-"}</td>
                        <td className="py-3 px-3 sm:px-4 text-center text-zinc-500 whitespace-nowrap">{item.date}</td>
                        <td className="py-3 px-3 sm:px-4 text-zinc-700 dark:text-zinc-300 font-medium whitespace-nowrap">
                          {item.serviceOrTable}
                        </td>
                        <td className="py-3 px-3 sm:px-4 text-center whitespace-nowrap">
                          <Badge
                            variant={
                              item.status === "Finalizada"
                                ? "success"
                                : item.status === "Cancelada"
                                ? "danger"
                                : "secondary"
                            }
                            className="text-[10px] font-extrabold"
                          >
                            {item.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 sm:px-4 text-right font-black text-sm text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                          S/ {item.total.toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="pt-2 text-right">
              <span className="text-xs text-zinc-400 font-medium">
                Gasto total de pedidos finalizados:{" "}
                <b className="text-zinc-900 dark:text-zinc-100 font-black">
                  S/ {(customersReport?.summary.totalSpent ?? 0).toFixed(2)}
                </b>
              </span>
            </div>
          </Card>
        </div>
      )}

      {/* Transaction Detail Modal */}
      {viewingReceipt && (
        <TransactionDetailModal
          comanda={viewingReceipt}
          isOpen={!!viewingReceipt}
          onClose={() => setViewingReceipt(null)}
          onReprint={() => {
            handleReprintReceipt(viewingReceipt)
            setViewingReceipt(null)
          }}
        />
      )}

      {/* Reset Box Modal */}
      <ResetBoxModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onConfirm={handleResetBox}
        isResetting={isResetting}
        currentTotal={salesReport?.summary.totalRevenue ?? 0}
        currentOrdersCount={salesReport?.summary.finalizedCount ?? 0}
      />
    </div>
  )
}
