"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Table as TableIcon } from "lucide-react"
import { toast } from "sonner"
import { useTables } from "@/app/dashboard/tables/useTables"
import { useAuth } from "@/app/auth/useAuth"
import { TableDetailView } from "../components/table-detail-view"
import { TablePaymentModal } from "../components/table-payment-modal"
import { TableOrder } from "@/types/table"

export default function TableDetailPage() {
  const params = useParams()
  const router = useRouter()
  const tableId = Number(params.id)
  const [isMounted, setIsMounted] = useState(false)
  const [isPaymentOpen, setIsPaymentOpen] = useState(false)

  const { token } = useAuth()
  const { tables, orders, closeTableOrder, closeTableOrderAsync, fetchData } = useTables()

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
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-8 text-center space-y-4 shadow-sm">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Mesa {table.label} ({table.status})
          </h2>
          <p className="text-sm text-zinc-500">
            No hay comandas registradas en esta mesa todavía.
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

  // Total amount calculation across all rounds
  const totalAmount = rounds.reduce((sum, round) => {
    return (
      sum + round.lines.reduce((rSum, line) => rSum + line.price * line.qty, 0)
    )
  }, 0)

  const handleCloseOrder = async (paymentInfo: any) => {
    if (token) {
      const allLines = rounds.flatMap((r) => r.lines)
      await closeTableOrderAsync(
        token,
        table.id,
        paymentInfo.method,
        paymentInfo.reference,
        paymentInfo.securityCode,
        paymentInfo.operationDate,
        totalAmount,
        allLines,
        paymentInfo.received,
        paymentInfo.change
      )
      setIsPaymentOpen(false)
      toast.success(`Mesa ${table.label} cobrada y cerrada exitosamente`)
      router.push("/dashboard/tables")
      return
    }

    closeTableOrder(table.id, paymentInfo)
    setIsPaymentOpen(false)
    toast.success(`Mesa ${table.label} cobrada y cerrada exitosamente`)
    router.push("/dashboard/tables")
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
      <TableDetailView
        table={table}
        order={order}
        onOpenPayment={() => setIsPaymentOpen(true)}
      />

      {/* Payment Process Modal */}
      <TablePaymentModal
        table={table}
        order={order}
        totalAmount={totalAmount}
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        onCloseOrder={handleCloseOrder}
      />
    </div>
  )
}
