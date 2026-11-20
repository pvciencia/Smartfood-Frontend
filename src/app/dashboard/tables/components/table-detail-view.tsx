import React, { useState } from "react"
import Link from "next/link"
import { ArrowLeft, PlusCircle, CheckCircle2, User, Layers } from "lucide-react"
import { Table, TableOrder } from "@/types/table"
import { TableStatusBadge } from "./table-status-badge"
import { TableTicketCard } from "./table-ticket-card"

interface TableDetailViewProps {
  table: Table
  order: TableOrder
  onOpenPayment: () => void
  onEditCustomer?: () => void
}

export const TableDetailView: React.FC<TableDetailViewProps> = ({
  table,
  order,
  onOpenPayment,
  onEditCustomer,
}) => {
  const rounds = order.rounds || []
  const [selectedRoundIndex, setSelectedRoundIndex] = useState<number>(
    rounds.length > 0 ? rounds.length - 1 : 0
  )

  const customerName =
    table.customerName ||
    table.customer?.name ||
    order.customerName ||
    order.customer?.name
  const customerDni =
    table.customerDni ||
    table.customer?.dni ||
    order.customerDni ||
    order.customer?.dni

  // Calculate accumulated total across all rounds
  const totalAccumulated = rounds.reduce((sum, round) => {
    return (
      sum +
      round.lines.reduce((rSum, line) => rSum + line.price * line.qty, 0)
    )
  }, 0)

  const activeRound = rounds[selectedRoundIndex] || rounds[0]

  return (
    <div className="space-y-4 max-w-3xl mx-auto pb-28 sm:pb-32">
      {/* 1. Context Minimalist Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          {/* Explicit Back to Tables Button */}
          <Link
            href="/dashboard/tables"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-bold transition-all shadow-2xs shrink-0"
            title="Volver a la vista general de mesas"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a Mesas</span>
          </Link>

          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg sm:text-xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
              Mesa {table.label}
            </h1>
            <TableStatusBadge status={table.status} />
          </div>
        </div>

        {/* Waiter & Customer info */}
        <div className="flex items-center gap-2.5 text-xs text-zinc-500 font-medium flex-wrap">
          <span className="flex items-center gap-1">
            <User className="w-3.5 h-3.5 text-zinc-400" />
            Mozo: <span className="font-bold text-zinc-700 dark:text-zinc-300">{order.waiter || table.waiter || "Garzón"}</span>
          </span>

          <span className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 font-semibold">
            <User className="w-3 h-3 text-[#F39200]" />
            Cliente: <span className="font-bold">{customerName || "Público General"}</span>
            {customerDni ? ` · ${customerDni}` : ""}
            {onEditCustomer && (
              <button
                type="button"
                onClick={onEditCustomer}
                className="ml-1 text-[11px] underline text-[#874800] dark:text-[#FDBA74] hover:text-[#F39200] cursor-pointer"
              >
                Cambiar
              </button>
            )}
          </span>

          {rounds.length > 1 && (
            <span className="text-[#874800] dark:text-[#FDBA74] font-bold">
              • {rounds.length} rondas
            </span>
          )}
        </div>
      </div>

      {/* 2. Rounds Selector Tabs (Only shown when multiple rounds exist) */}
      {rounds.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-[11px] text-zinc-400 font-semibold flex items-center gap-1 mr-1 shrink-0">
            <Layers className="w-3.5 h-3.5 text-zinc-400" /> Rondas:
          </span>
          {rounds.map((r, idx) => {
            const isSelected = selectedRoundIndex === idx
            const roundItemCount = r.lines.reduce((sum, l) => sum + l.qty, 0)

            return (
              <button
                key={r.id || idx}
                type="button"
                onClick={() => setSelectedRoundIndex(idx)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? "bg-[#1A1A1A] text-white dark:bg-[#F8F5EE] dark:text-[#1A1A1A] shadow-sm"
                    : "bg-[#ECE8DE] dark:bg-zinc-800 text-zinc-700 dark:text-zinc-400 hover:bg-[#E5DFD3] dark:hover:bg-zinc-700 border border-transparent"
                }`}
              >
                <span>Ronda {idx + 1}</span>
                <span className="text-[10px] opacity-70">
                  #{r.comandaNum || 1000 + idx + 1}
                </span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${
                    isSelected
                      ? "bg-white/20 text-white dark:bg-zinc-900/20 dark:text-zinc-900"
                      : "bg-[#E5DFD3] dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {roundItemCount}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {/* 3. Active Ticket Card Display (100% Prominent in center) */}
      {activeRound ? (
        <div className="pt-1">
          <TableTicketCard
            round={activeRound}
            roundNumber={selectedRoundIndex + 1}
            table={table}
            waiter={order.waiter}
          />
        </div>
      ) : (
        <div className="p-8 text-center bg-white dark:bg-zinc-900 border border-dashed border-[#E5DFD3] dark:border-zinc-800 rounded-3xl">
          <p className="text-sm text-zinc-500 font-medium">
            No hay rondas registradas aún para esta mesa.
          </p>
        </div>
      )}

      {/* 4. Sticky Bottom Action Bar (Floating for comfortable thumb access) */}
      <div className="fixed bottom-4 left-4 right-4 z-40 max-w-2xl mx-auto">
        <div className="bg-white/95 dark:bg-[#1A1A1A]/95 backdrop-blur-md border border-[#E5DFD3] dark:border-zinc-800 p-2 sm:p-2.5 rounded-2xl shadow-2xl flex items-center gap-2">
          {/* + Nueva Ronda */}
          <Link
            href={`/dashboard/tables/${table.id}/select-products`}
            className="flex-1 py-3 px-4 rounded-xl bg-[#F39200] hover:bg-[#D97706] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md shadow-[#F39200]/25 active:scale-95 transition-all text-center"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ Nueva Ronda</span>
          </Link>

          {/* Cobrar Mesa */}
          <button
            type="button"
            onClick={onOpenPayment}
            className="flex-1 py-3 px-4 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md shadow-[#059669]/25 active:scale-95 transition-all text-center cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Cobrar · S/ {totalAccumulated.toFixed(2)}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
