"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Table as TableIcon } from "lucide-react"
import { toast } from "sonner"
import { useTables } from "@/app/dashboard/tables/useTables"
import { useAuth } from "@/app/auth/useAuth"
import { TableDetailView } from "../components/table-detail-view"
import { CustomerAssignDialog } from "../components/customer-assign-dialog"
import { TableOrder, ReceiptType } from "@/types/table"

export default function TableDetailPage() {
  const params = useParams()
  const router = useRouter()
  const tableId = Number(params.id)
  const [isMounted, setIsMounted] = useState(false)
  const [isCustomerModalForPayment, setIsCustomerModalForPayment] = useState(false)
  const [isEditCustomerOpen, setIsEditCustomerOpen] = useState(false)

  const { token } = useAuth()
  const {
    tables,
    orders,
    openTable,
    updateTableCustomerAsync,
    fetchData,
  } = useTables()

  useEffect(() => {
    setIsMounted(true)
    if (token && tables.length === 0) {
      fetchData(token)
    }
  }, [token, tables.length, fetchData])

  const table = tables.find((t) => t.id === tableId)

  // Resolve effective order from local state or backend table.activeOrder
  const rawOrder = tableId ? orders[tableId] : undefined
  const backendActiveOrder = table?.activeOrder as any

  let order: TableOrder | undefined = rawOrder
  if (!order && backendActiveOrder) {
    order = {
      tableId,
      waiter: backendActiveOrder.waiter || table?.waiter || "Garzón",
      rounds: backendActiveOrder.rounds || [],
      draftLines: [],
      openedAt: backendActiveOrder.openedAt || new Date(),
    }
  } else if (order && (!order.rounds || order.rounds.length === 0) && backendActiveOrder?.rounds?.length) {
    order = {
      ...order,
      rounds: backendActiveOrder.rounds,
    }
  }

  const rounds = order?.rounds || []
  const hasRounds = rounds.length > 0

  useEffect(() => {
    // Only redirect to select-products if table is free and has no rounds
    if (isMounted && table && table.status === "libre" && !hasRounds) {
      router.replace(`/dashboard/tables/${table.id}/select-products`)
    }
  }, [isMounted, table, hasRounds, router])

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

  if (!order || !hasRounds) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
        <div className="text-center py-16 bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-800 rounded-3xl p-8 space-y-4 shadow-sm">
          <h2 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100">
            Mesa {table.label} sin consumos activos
          </h2>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            Esta mesa se encuentra abierta pero aún no tiene rondas enviadas a cocina.
          </p>
          <Link
            href={`/dashboard/tables/${table.id}/select-products`}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F39200] hover:bg-[#D97706] text-white font-bold rounded-xl text-xs shadow-md shadow-[#F39200]/25 transition-all"
          >
            Agregar Platos a la Comanda
          </Link>
        </div>
      </div>
    )
  }

  // Handle flow when clicking "Cobrar": prompts customer/comprobante modal then sends to payment page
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
    openTable(table.id, table.waiter || "Garzón", {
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
      toast.success(`Cliente actualizado: ${cust.name}`)
      fetchData(token)
    } else {
      toast.success(`Cliente actualizado: ${cust.name}`)
    }
    try {
      localStorage.setItem(`table_${table.id}_receipt_type`, cust.receiptType)
    } catch {}
    setIsEditCustomerOpen(false)
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
      <TableDetailView
        table={table}
        order={order}
        onOpenPayment={() => setIsCustomerModalForPayment(true)}
        onEditCustomer={() => setIsEditCustomerOpen(true)}
      />

      {/* Customer & Comprobante Modal Triggered On Cobrar */}
      <CustomerAssignDialog
        isOpen={isCustomerModalForPayment}
        tableLabel={`Mesa ${table.label}`}
        onClose={() => setIsCustomerModalForPayment(false)}
        onConfirm={handleConfirmCustomerAndGoToPayment}
        title="Datos para Cobro y Comprobante"
        confirmButtonText="Continuar al Pago"
        initialData={{
          dni: order?.customerDni || table.customerDni,
          name: order?.customerName || table.customerName,
          receiptType: (table.customerDni?.length === 11 ? "FACTURA" : "BOLETA"),
        }}
      />

      {/* Edit Customer Modal */}
      <CustomerAssignDialog
        isOpen={isEditCustomerOpen}
        tableLabel={`Mesa ${table.label}`}
        onClose={() => setIsEditCustomerOpen(false)}
        onConfirm={handleUpdateCustomer}
        isEditMode={true}
        title="Modificar Cliente / Comprobante"
        confirmButtonText="Guardar Cambios"
        initialData={{
          dni: order?.customerDni || table.customerDni,
          name: order?.customerName || table.customerName,
          receiptType: (table.customerDni?.length === 11 ? "FACTURA" : "BOLETA"),
        }}
      />
    </div>
  )
}
