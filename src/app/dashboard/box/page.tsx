"use client"

import React, { useEffect, useState } from "react"
import { useTables } from "@/app/dashboard/tables/useTables"
import { ClosedComanda } from "@/types"
import { BoxStatCards } from "./components/box-stat-cards"
import { BoxFilters, BoxFilter } from "./components/box-filters"
import { TransactionList } from "./components/transaction-list"
import { TransactionDetailModal } from "./components/transaction-detail-modal"
import { ResetBoxModal } from "./components/reset-box-modal"
import { printThermalReceipt } from "./utils/print-thermal-receipt"
import { useAuth } from "@/app/auth/useAuth"
import { getClosedComandasApi, resetBoxApi } from "./api"
import { Button } from "@/components/ui/button"
import { RotateCcw, Clock, Sparkles } from "lucide-react"
import { toast } from "sonner"

export default function BoxPage() {
  const { token } = useAuth()
  const { closedComandas: localClosedComandas, clearClosedComandas } = useTables()
  const [remoteComandas, setRemoteComandas] = useState<ClosedComanda[]>([])
  const [filter, setFilter] = useState<BoxFilter>("todos")
  const [search, setSearch] = useState("")
  const [viewingReceipt, setViewingReceipt] = useState<ClosedComanda | null>(null)
  const [isResetModalOpen, setIsResetModalOpen] = useState(false)
  const [isResetting, setIsResetting] = useState(false)

  const loadData = () => {
    if (token) {
      getClosedComandasApi(token)
        .then((data) => {
          const mapped: ClosedComanda[] = data.map((c) => ({
            id: c.id,
            tableId: c.tableId,
            tableLabel: c.tableLabel,
            floorName: c.floorName,
            waiter: c.waiter,
            cashierName: c.cashierName,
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
        })
        .catch((err) => console.error("Error cargando caja del backend:", err))
    }
  }

  useEffect(() => {
    loadData()
  }, [token])

  const allComandas = [...remoteComandas, ...localClosedComandas]

  const sorted = [...allComandas].sort((a, b) => {
    const timeA =
      a.closedAt instanceof Date
        ? a.closedAt.getTime()
        : new Date(a.closedAt).getTime()
    const timeB =
      b.closedAt instanceof Date
        ? b.closedAt.getTime()
        : new Date(b.closedAt).getTime()
    return timeB - timeA
  })

  const filtered = sorted.filter((c) => {
    if (filter !== "todos" && c.payment?.method !== filter) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      if (
        !c.tableLabel.toLowerCase().includes(q) &&
        !c.waiter.toLowerCase().includes(q)
      ) {
        return false
      }
    }
    return true
  })

  const currentTotalAmount = sorted.reduce((sum, c) => sum + c.total, 0)

  const handleReprint = (comanda: ClosedComanda) => {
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

  const handleResetBox = async () => {
    if (!token) {
      toast.error("Debes iniciar sesión para realizar esta acción")
      return
    }

    setIsResetting(true)
    try {
      const res = await resetBoxApi(token)
      setRemoteComandas([])
      clearClosedComandas()
      setIsResetModalOpen(false)
      toast.success(res.message || "Caja vaciada e historial archivado con éxito")
    } catch (error: any) {
      console.error("Error al vaciar caja:", error)
      toast.error(error.message || "No se pudo vaciar la caja")
    } finally {
      setIsResetting(false)
    }
  }

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      {/* Transaction Detail Modal */}
      <TransactionDetailModal
        comanda={viewingReceipt}
        isOpen={!!viewingReceipt}
        onClose={() => setViewingReceipt(null)}
        onReprint={handleReprint}
      />

      {/* Reset Box Confirmation Modal */}
      <ResetBoxModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onConfirm={handleResetBox}
        isResetting={isResetting}
        currentTotal={currentTotalAmount}
        currentOrdersCount={sorted.length}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              Control de Caja y Facturación
            </h1>
            <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ECE8DE] text-[#874800] dark:bg-amber-950/50 dark:text-amber-300 border border-[#E5DFD3] dark:border-amber-900/40">
              <Clock className="w-3 h-3" />
              Auto-vaciado a medianoche (12:00 AM)
            </span>
          </div>
          <p className="text-sm text-zinc-500 mt-1">
            Historial centralizado de cobros, arqueo de caja y comprobantes digitales emitidos en el restaurante.
          </p>
        </div>

        {/* Action Button: Vaciar Caja */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            onClick={() => setIsResetModalOpen(true)}
            variant="outline"
            className="border-rose-300 text-rose-700 hover:bg-rose-50 hover:border-rose-400 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/50 rounded-2xl text-xs font-black gap-2 py-2.5 px-4 shadow-xs transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Vaciar Caja (Dejar en 0)</span>
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <BoxStatCards history={sorted} />

      {/* Filters & Search */}
      <BoxFilters
        filter={filter}
        onFilterChange={setFilter}
        search={search}
        onSearchChange={setSearch}
      />

      {/* Transaction List */}
      <TransactionList
        history={filtered}
        onViewReceipt={setViewingReceipt}
        onReprint={handleReprint}
      />
    </div>
  )
}
