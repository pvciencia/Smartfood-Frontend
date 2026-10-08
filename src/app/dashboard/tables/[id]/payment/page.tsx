"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Table as TableIcon } from "lucide-react"
import { toast } from "sonner"
import { useTables } from "@/app/dashboard/tables/useTables"
import { PaymentView } from "../../components/payment-view"
import { useAuth } from "@/app/auth/useAuth"

export default function TablePaymentPage() {
  const params = useParams()
  const router = useRouter()
  const tableId = Number(params.id)
  const [isMounted, setIsMounted] = useState(false)

  const { token } = useAuth()
  const { tables, floors, orders, closeTableOrder, closeTableOrderAsync, fetchData } = useTables()

  useEffect(() => {
    setIsMounted(true)
    if (token && tables.length === 0) {
      fetchData(token)
    }
  }, [token, tables.length, fetchData])

  const table = tables.find((t) => t.id === tableId)
  const order = tableId ? orders[tableId] : undefined
  const floor = table ? floors.find((f) => f.id === table.floorId) : undefined

  if (!isMounted) return null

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

  // Calculate total amount across previous rounds and draft lines
  const existingRounds = order?.rounds || []
  const roundsTotal = existingRounds.reduce((sum, r) => {
    return sum + r.lines.reduce((lSum, l) => lSum + l.price * l.qty, 0)
  }, 0)

  const draftLines = order?.draftLines || []
  const draftTotal = draftLines.reduce((acc, l) => acc + l.price * l.qty, 0)

  const totalAmount = roundsTotal + draftTotal

  const allLines: any[] = []
  existingRounds.forEach((r) => allLines.push(...r.lines))
  draftLines.forEach((l) => allLines.push(l))

  const handleCloseOrder = async (paymentInfo: any): Promise<boolean> => {
    if (token) {
      const ok = await closeTableOrderAsync(
        token,
        table.id,
        paymentInfo.method,
        paymentInfo.reference,
        paymentInfo.securityCode,
        paymentInfo.operationDate,
        totalAmount,
        allLines,
        paymentInfo.received,
        paymentInfo.change,
        paymentInfo.payments
      )
      if (ok) {
        toast.success(`Mesa ${table.label} cobrada y liberada exitosamente`)
        return true
      }
      return false
    }

    closeTableOrder(table.id, paymentInfo)
    toast.success(`Mesa ${table.label} cobrada y liberada exitosamente`)
    return true
  }

  return (
    <PaymentView
      table={table}
      order={order}
      floorName={floor?.name}
      totalAmount={totalAmount}
      onBack={() => router.push(`/dashboard/tables/${table.id}`)}
      onCloseOrder={handleCloseOrder}
    />
  )
}
