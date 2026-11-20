"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft,
  Table as TableIcon,
  Layers,
  User,
  PlusCircle,
  ShoppingBag,
  ArrowRight,
  Receipt,
} from "lucide-react"
import { toast } from "sonner"
import { useTables } from "@/app/dashboard/tables/useTables"
import { TableStatusBadge } from "../../components/table-status-badge"
import { ProductCatalog } from "../../components/product-catalog"
import { OrderSummarySidebar } from "../../components/order-summary-sidebar"
import { CustomerAssignDialog } from "../../components/customer-assign-dialog"
import { Product, ReceiptType } from "@/types/table"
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
    updateTableCustomerAsync,
  } = useTables()

  const [isCustomerModalForPayment, setIsCustomerModalForPayment] = useState(false)
  const [isEditCustomerOpen, setIsEditCustomerOpen] = useState(false)

  const table = tables.find((t) => t.id === tableId)
  const order = tableId ? orders[tableId] : undefined
  const floor = table ? floors.find((f) => f.id === table.floorId) : undefined

  const currentCustomerName =
    order?.customerName ||
    order?.customer?.name ||
    table?.customerName ||
    table?.customer?.name
  const currentCustomerDni =
    order?.customerDni ||
    order?.customer?.dni ||
    table?.customerDni ||
    table?.customer?.dni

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

  // Handle flow when clicking "Cobrar": prompts customer/comprobante modal then sends to payment page
  const handleOpenCobrar = () => {
    setIsCustomerModalForPayment(true)
  }

  const handleConfirmCustomerAndGoToPayment = async (data: {
    dni: string
    name: string
    phone?: string
    email?: string
    receiptType: ReceiptType
  }) => {
    if (token) {
      await updateTableCustomerAsync(token, table.id, {
        dni: data.dni,
        name: data.name,
        phone: data.phone,
        email: data.email,
      })
    }
    openTable(table.id, table.waiter || loggedInUserName, {
      dni: data.dni,
      name: data.name,
      phone: data.phone,
      email: data.email,
    })
    try {
      localStorage.setItem(`table_${table.id}_receipt_type`, data.receiptType)
    } catch {}
    setIsCustomerModalForPayment(false)
    router.push(`/dashboard/tables/${table.id}/payment`)
  }

  const handleUpdateCustomer = async (cust: {
    dni: string
    name: string
    phone?: string
    email?: string
    receiptType: ReceiptType
  }) => {
    if (token) {
      await updateTableCustomerAsync(token, table.id, cust)
    }
    openTable(table.id, table.waiter || loggedInUserName, cust)
    try {
      localStorage.setItem(`table_${table.id}_receipt_type`, cust.receiptType)
    } catch {}
    toast.success(`Cliente actualizado: ${cust.name}`)
    setIsEditCustomerOpen(false)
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

              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-[#F39200]/15 text-[#874800] dark:bg-[#F39200]/20 dark:text-[#FDBA74] border border-[#F39200]/30">
                <PlusCircle className="w-3.5 h-3.5" />
                Creando Ronda {nextRoundNum}
              </span>
            </div>

            <div className="flex items-center gap-2.5 text-xs text-zinc-500 font-medium mt-0.5 flex-wrap">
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
              {currentCustomerName ? (
                <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 font-semibold">
                  <User className="w-3 h-3 text-[#F39200]" />
                  Cliente: <span className="font-bold">{currentCustomerName}</span>
                  {currentCustomerDni ? ` · ${currentCustomerDni}` : ""}
                  <button
                    type="button"
                    onClick={() => setIsEditCustomerOpen(true)}
                    className="ml-1 text-[11px] underline text-[#874800] dark:text-[#FDBA74] hover:text-[#F39200] cursor-pointer"
                  >
                    Cambiar
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEditCustomerOpen(true)}
                  className="flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 underline cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Identificar cliente (opcional)</span>
                </button>
              )}
              {existingRounds.length > 0 && (
                <span className="text-[#874800] dark:text-[#FDBA74] font-semibold">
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
            onOpenPayment={handleOpenCobrar}
            onAddMoreClick={() => setMobileTab("catalog")}
            submitButtonText={`Enviar Ronda ${nextRoundNum}`}
            showCobrarButton={existingRounds.length > 0}
          />
        </div>
      </div>

      {/* Mobile Floating Bottom Bar for Quick Order Access */}
      {mobileTab === "catalog" && draftCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-40 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileTab("order")}
            className="w-full py-3.5 px-5 bg-[#F39200] hover:bg-[#D97706] text-white rounded-2xl font-extrabold text-sm shadow-xl shadow-[#F39200]/30 flex items-center justify-between transition-all active:scale-[0.98] cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-white text-[#874800] font-black text-xs flex items-center justify-center">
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

      {/* Customer & Comprobante Modal Triggered On Cobrar */}
      <CustomerAssignDialog
        isOpen={isCustomerModalForPayment}
        tableLabel={`Mesa ${table.label}`}
        onClose={() => setIsCustomerModalForPayment(false)}
        onConfirm={handleConfirmCustomerAndGoToPayment}
        title="Datos para Cobro y Comprobante"
        confirmButtonText="Continuar al Pago"
        initialData={{
          dni: currentCustomerDni,
          name: currentCustomerName,
          receiptType: (currentCustomerDni?.length === 11 ? "FACTURA" : "BOLETA"),
        }}
      />

      {/* Edit Customer Dialog */}
      <CustomerAssignDialog
        isOpen={isEditCustomerOpen}
        tableLabel={`Mesa ${table.label}`}
        onClose={() => setIsEditCustomerOpen(false)}
        onConfirm={handleUpdateCustomer}
        isEditMode={true}
        title="Modificar Cliente / Comprobante"
        confirmButtonText="Guardar Cambios"
        initialData={{
          dni: currentCustomerDni,
          name: currentCustomerName,
          receiptType: (currentCustomerDni?.length === 11 ? "FACTURA" : "BOLETA"),
        }}
      />
    </div>
  )
}
