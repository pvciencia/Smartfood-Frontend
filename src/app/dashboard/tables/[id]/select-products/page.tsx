"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Table as TableIcon, Layers, User, PlusCircle, ShoppingBag, ArrowRight } from "lucide-react"
import { toast } from "sonner"
import { useTables } from "@/app/dashboard/tables/useTables"
import { TableStatusBadge } from "../../components/table-status-badge"
import { ProductCatalog } from "../../components/product-catalog"
import { OrderSummarySidebar } from "../../components/order-summary-sidebar"
import { TablePaymentModal } from "../../components/table-payment-modal"
import { Product } from "@/types/table"
import { useAuth } from "@/app/auth/useAuth"
import { useCatalog } from "@/app/dashboard/products/useCatalog"


export default function SelectProductsPage() {
  const params = useParams()
  const router = useRouter()
  const tableId = Number(params.id)
  const [isMounted, setIsMounted] = useState(false)
  const [mobileTab, setMobileTab] = useState<"catalog" | "order">("catalog")

  const { products: catalogProducts, fetchCatalog } = useCatalog()

  const { token, user } = useAuth()
  const loggedInUserName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.email
    : "Garzón"

  useEffect(() => {
    setIsMounted(true)
    if (token) {
      fetchCatalog(token)
    }
  }, [token, fetchCatalog])

  const {
    tables,
    floors,
    orders,
    openTable,
    addDraftLine,
    addMenuDraftLine,
    updateDraftQty,
    removeDraftLine,
    confirmRound,
    confirmRoundAsync,
    closeTableOrder,
  } = useTables()

  const [isPaymentOpen, setIsPaymentOpen] = useState(false)

  const table = tables.find((t) => t.id === tableId)
  const order = tableId ? orders[tableId] : undefined
  const floor = table ? floors.find((f) => f.id === table.floorId) : undefined

  if (!isMounted) {
    return null
  }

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
          La mesa especificada no existe o fue removida del sistema.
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

  const existingRounds = order?.rounds || []
  const nextRoundNum = existingRounds.length + 1

  // Accumulated total from previous rounds
  const totalAccumulatedPrevious = existingRounds.reduce((sum, r) => {
    return sum + r.lines.reduce((lSum, l) => lSum + l.price * l.qty, 0)
  }, 0)

  const handleOpenTable = (waiterName: string) => {
    openTable(table.id, waiterName || loggedInUserName)
  }

  const handleAddProduct = (product: Product, qty: number = 1) => {
    if (table.status === "libre") {
      openTable(table.id, loggedInUserName)
    }
    addDraftLine(table.id, product, qty)
    toast.info(`Añadido: ${product.name}`)
  }

  const handleAddMenu = (payload: {
    entry: Product
    fondo: Product
    qty: number
    notes?: string
    price: number
  }) => {
    if (table.status === "libre") {
      openTable(table.id, loggedInUserName)
    }
    addMenuDraftLine(
      table.id,
      payload.entry,
      payload.fondo,
      payload.qty,
      payload.price,
      payload.notes
    )
    toast.success(`Menú añadido: ${payload.entry.name} + ${payload.fondo.name}`)
  }

  const handleConfirmRound = async (menuPrice?: number) => {
    if (table.status === "libre") {
      openTable(table.id, loggedInUserName)
    }

    if (token) {
      const ok = await confirmRoundAsync(token, table.id, menuPrice)
      if (ok) {
        toast.success(`Ronda ${nextRoundNum} enviada a cocina exitosamente`)
        router.push(`/dashboard/tables/${table.id}`)
        return
      }
    }

    confirmRound(table.id, menuPrice)
    toast.success(`Ronda ${nextRoundNum} enviada a cocina exitosamente`)
    router.push(`/dashboard/tables/${table.id}`)
  }

  const handleCloseOrder = (paymentInfo: any) => {
    closeTableOrder(table.id, paymentInfo)
    setIsPaymentOpen(false)
    toast.success(`Mesa ${table.label} cobrada y cerrada exitosamente`)
    router.push("/dashboard/tables")
  }

  const draftLines = order?.draftLines || []
  const draftTotal = draftLines.reduce((acc, l) => acc + l.price * l.qty, 0)
  const draftCount = draftLines.reduce((acc, l) => acc + l.qty, 0)

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6 pb-24 lg:pb-8">
      {/* Context Banner Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => {
              if (mobileTab === "order") {
                setMobileTab("catalog")
              } else if (existingRounds.length > 0) {
                router.push(`/dashboard/tables/${table.id}`)
              } else {
                router.push("/dashboard/tables")
              }
            }}
            className="p-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-all shadow-xs shrink-0 cursor-pointer"
            title="Regresar"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
                Mesa {table.label}
              </h1>
              <TableStatusBadge status={table.status} />

              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                <PlusCircle className="w-3.5 h-3.5" />
                Creando Ronda {nextRoundNum}
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs text-zinc-500 font-medium mt-0.5">
              <span className="flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-zinc-400" />
                {floor?.name || "Primer Piso"}
              </span>
              {table.waiter && (
                <span className="flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-zinc-400" />
                  Garzón: {table.waiter}
                </span>
              )}
              {existingRounds.length > 0 && (
                <span className="text-purple-700 dark:text-purple-400 font-semibold">
                  • {existingRounds.length} {existingRounds.length === 1 ? "ronda anterior" : "rondas anteriores"}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Product Catalog */}
        <div className={`lg:col-span-7 xl:col-span-8 ${mobileTab === "catalog" ? "block" : "hidden lg:block"}`}>
          <ProductCatalog
            products={catalogProducts}
            draftLines={draftLines}
            onAddProduct={handleAddProduct}
            onAddMenu={handleAddMenu}
            onUpdateDraftQty={(lineId, delta) => updateDraftQty(table.id, lineId, delta)}
          />
        </div>

        {/* Right Column: Order Summary Sidebar */}
        <div className={`lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 ${mobileTab === "order" ? "block" : "hidden lg:block"}`}>
          <OrderSummarySidebar
            table={table}
            order={order}
            onOpenTable={handleOpenTable}
            onUpdateQty={(lineId, delta) => updateDraftQty(table.id, lineId, delta)}
            onRemoveLine={(lineId) => removeDraftLine(table.id, lineId)}
            onConfirmRound={handleConfirmRound}
            onOpenPayment={() => router.push(`/dashboard/tables/${table.id}/payment`)}
            onAddMoreClick={() => setMobileTab("catalog")}
            submitButtonText={`Enviar Ronda ${nextRoundNum}`}
          />
        </div>
      </div>

      {/* Mobile Floating Bottom Bar for Quick Order Access */}
      {mobileTab === "catalog" && draftCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-40 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileTab("order")}
            className="w-full py-3.5 px-5 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl font-extrabold text-sm shadow-xl shadow-purple-600/30 flex items-center justify-between transition-all active:scale-[0.98] cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-white text-purple-700 font-black text-xs flex items-center justify-center">
                {draftCount}
              </div>
              <span>Ver pedido agregado</span>
            </div>
            <div className="flex items-center gap-2 font-black">
              <span>S/ {draftTotal.toFixed(2)}</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* Payment Process Modal */}
      <TablePaymentModal
        table={table}
        order={order}
        totalAmount={totalAccumulatedPrevious + draftTotal}
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        onCloseOrder={handleCloseOrder}
      />
    </div>
  )
}
