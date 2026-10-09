"use client"

import React from "react"
import { DollarSign, Wallet, Smartphone, Layers } from "lucide-react"
import { ClosedComanda, PaymentMethod } from "@/types"
import { Card } from "@/components/ui/card"

interface BoxStatCardsProps {
  history: ClosedComanda[]
}

export const BoxStatCards: React.FC<BoxStatCardsProps> = ({ history }) => {
  const totalCobrado = history.reduce((s, c) => s + c.total, 0)

  const byMethod = (m: PaymentMethod) =>
    history
      .filter((c) => c.payment?.method === m)
      .reduce((s, c) => s + c.total, 0)

  const countByMethod = (m: PaymentMethod) =>
    history.filter((c) => c.payment?.method === m).length

  const stats = [
    {
      label: "Total Recaudado",
      amount: totalCobrado,
      count: history.length,
      unit: "ventas",
      icon: DollarSign,
      color: "text-[#874800] dark:text-[#F39200]",
      bg: "bg-[#F39200]/15 dark:bg-[#F39200]/20",
    },
    {
      label: "Efectivo",
      amount: byMethod("efectivo"),
      count: countByMethod("efectivo"),
      unit: "transacciones",
      icon: Wallet,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      label: "Yape",
      amount: byMethod("yape"),
      count: countByMethod("yape"),
      unit: "transacciones",
      icon: Smartphone,
      color: "text-purple-600 dark:text-purple-400",
      bg: "bg-purple-500/10",
    },
    {
      label: "Plin",
      amount: byMethod("plin"),
      count: countByMethod("plin"),
      unit: "transacciones",
      icon: Layers,
      color: "text-sky-600 dark:text-sky-400",
      bg: "bg-sky-500/10",
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((s) => {
        const Icon = s.icon
        return (
          <Card key={s.label} className="p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
                {s.label}
              </span>
              <div className={`p-2 rounded-xl ${s.bg} ${s.color}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="mt-3">
              <div className="text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
                S/ {s.amount.toFixed(2)}
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">
                {s.count} {s.unit}
              </p>
            </div>
          </Card>
        )
      })}
    </div>
  )
}
