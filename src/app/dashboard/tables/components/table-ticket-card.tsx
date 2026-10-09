"use client"

import React from "react"
import { Printer } from "lucide-react"
import { Round, Table } from "@/types/table"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { printComandaTicket } from "../utils/print-ticket"

interface TableTicketCardProps {
  round: Round
  roundNumber: number
  table: Table
  waiter: string
  onPrint?: () => void
}

export const TableTicketCard: React.FC<TableTicketCardProps> = ({
  round,
  roundNumber,
  table,
  waiter,
  onPrint,
}) => {
  const sentDate = round.sentAt ? new Date(round.sentAt) : new Date()
  const timeFormatted = format(sentDate, "hh:mm a", { locale: es })
  const dateFormatted = format(sentDate, "dd/MM/yyyy", { locale: es })

  const totalPlatos = round.lines.length

  const handlePrint = () => {
    if (onPrint) {
      onPrint()
    } else {
      printComandaTicket(round, roundNumber, table.label, waiter)
    }
  }

  return (
    <div className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-[#E5DFD3] dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xl text-zinc-900 dark:text-zinc-100">
      {/* Header Dark Card */}
      <div className="bg-[#1A1A1A] text-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#F39200]">
            RESTAURANTE ANTICUCHERÍA MATÍAS · RONDA {roundNumber}
          </span>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white/90 border border-white/20 transition-all shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir
          </button>
        </div>

        <div className="flex items-center justify-between pt-1">
          <h2 className="text-2xl font-black tracking-tight text-white">
            Comanda
          </h2>
          <span className="text-2xl font-black text-[#F39200] tracking-tight">
            #{round.comandaNum || 1000 + roundNumber}
          </span>
        </div>
      </div>

      {/* Info Bar (Mesa, Mozo, Hora) */}
      <div className="grid grid-cols-3 bg-[#FAF8F3] dark:bg-zinc-800/40 border-b border-[#E5DFD3] dark:border-zinc-800/80">
        <div className="py-3 px-3 text-center border-r border-[#E5DFD3] dark:border-zinc-800/60">
          <span className="block text-[9px] font-black uppercase tracking-wider text-zinc-400">
            MESA
          </span>
          <span className="font-black text-xl text-[#874800] dark:text-[#FDBA74]">
            {table.label}
          </span>
        </div>

        <div className="py-3 px-3 text-center border-r border-[#E5DFD3] dark:border-zinc-800/60">
          <span className="block text-[9px] font-black uppercase tracking-wider text-zinc-400">
            MOZO
          </span>
          <span className="font-bold text-xs text-zinc-800 dark:text-zinc-200 mt-1 block truncate">
            {waiter}
          </span>
        </div>

        <div className="py-3 px-3 text-center">
          <span className="block text-[9px] font-black uppercase tracking-wider text-zinc-400">
            HORA
          </span>
          <span className="font-bold text-xs text-zinc-800 dark:text-zinc-200 mt-0.5 block">
            {timeFormatted}
          </span>
          <span className="block text-[9px] text-zinc-400 font-medium">
            {dateFormatted}
          </span>
        </div>
      </div>

      {/* Items Table */}
      <div className="p-5 space-y-4">
        <div className="flex items-center text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 pb-2 border-b border-[#E5DFD3] dark:border-zinc-800">
          <span className="w-14">CANT</span>
          <span className="flex-1">DESCRIPCIÓN</span>
        </div>

        <div className="space-y-3 min-h-[80px]">
          {round.lines.map((line, idx) => (
            <div key={line.id || idx} className="text-xs space-y-0.5">
              <div className="flex items-start">
                <span className="w-14 font-black text-[#874800] dark:text-[#FDBA74] text-sm shrink-0 tracking-wide">
                  {line.qty} X
                </span>
                <span className="flex-1 font-bold text-zinc-900 dark:text-zinc-100 leading-tight">
                  {line.name}
                </span>
              </div>

              {line.dishEntry && line.dishMain && (
                <div className="pl-14 text-[11px] text-zinc-600 dark:text-zinc-400 space-y-0.5">
                  <p className="flex items-center gap-1">
                    <span className="text-amber-600 font-bold">• Entrada:</span>
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">{line.dishEntry}</span>
                  </p>
                  <p className="flex items-center gap-1">
                    <span className="text-[#874800] font-bold">• Fondo:</span>
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">{line.dishMain}</span>
                  </p>
                </div>
              )}

              {line.notes && (
                <div className="pl-14 text-[10px] text-zinc-400 italic">
                  ↳ {line.notes}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer Summary */}
        <div className="pt-4 border-t border-[#E5DFD3] dark:border-zinc-800 flex items-center justify-between text-xs">
          <span className="font-extrabold uppercase tracking-wider text-zinc-400 text-[10px]">
            TOTAL PLATOS
          </span>
          <span className="font-black text-[#874800] dark:text-[#FDBA74] text-base">
            {totalPlatos}
          </span>
        </div>
      </div>
    </div>
  )
}
