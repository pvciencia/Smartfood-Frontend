"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { Users, Clock, ChevronRight, History, Layers, Unlink } from "lucide-react"
import { Table, TableOrder } from "@/types/table"
import { TableStatusBadge } from "./table-status-badge"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface TableCardProps {
  table: Table
  order?: TableOrder
  onHistoryClick?: (table: Table) => void
  onUncombineClick?: (table: Table) => void
  onDragStart?: (e: React.DragEvent, table: Table) => void
  onDragOver?: (e: React.DragEvent, table: Table) => void
  onDragLeave?: (e: React.DragEvent, table: Table) => void
  onDrop?: (e: React.DragEvent, targetTable: Table) => void
  isDragOver?: boolean
}

export const TableCard: React.FC<TableCardProps> = ({
  table,
  order,
  onHistoryClick,
  onUncombineClick,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  isDragOver = false,
}) => {
  const [elapsed, setElapsed] = useState<string | null>(null)

  useEffect(() => {
    if (!order?.openedAt) {
      setElapsed(null)
      return
    }
    const diffMs = Date.now() - new Date(order.openedAt).getTime()
    const mins = Math.floor(diffMs / 60000)
    if (mins < 1) setElapsed("recién")
    else if (mins < 60) setElapsed(`${mins} min`)
    else setElapsed(`${Math.floor(mins / 60)}h ${mins % 60}m`)
  }, [order?.openedAt])

  const draftLinesCount = order?.draftLines.length || 0
  const roundsCount = order?.rounds.length || 0

  const hasJoinedTables = table.joinedTables && table.joinedTables.length > 0
  const isJoinedChild = !!table.parentTableId

  // Combined Avatar & Label formatting
  let combinedLabel = `Mesa ${table.label}`
  let avatarLabel = String(table.label)

  if (hasJoinedTables) {
    const joinedLabels = table.joinedTables!.map((j) => j.label).join(" + ")
    combinedLabel = `Mesa ${table.label} + ${joinedLabels}`
    avatarLabel = `${table.label}+${table.joinedTables!.map((j) => j.label).join("+")}`
  } else if (isJoinedChild && table.parentTableLabel) {
    combinedLabel = `Mesa ${table.label} (en Mesa ${table.parentTableLabel})`
  }

  // Target href logic
  const targetHref =
    table.status.toLowerCase() === "libre" || roundsCount === 0
      ? `/dashboard/tables/${table.id}/select-products`
      : `/dashboard/tables/${table.id}`

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart && onDragStart(e, table)}
      onDragOver={(e) => onDragOver && onDragOver(e, table)}
      onDragLeave={(e) => onDragLeave && onDragLeave(e, table)}
      onDrop={(e) => onDrop && onDrop(e, table)}
      className="relative group transition-all"
    >
      <Card
        className={`cursor-grab active:cursor-grabbing hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all relative overflow-hidden flex flex-col justify-between h-full ${isDragOver
          ? "border-2 border-purple-500 bg-purple-50/80 dark:bg-purple-950/60 shadow-lg scale-[1.02]"
          : "border-zinc-200 dark:border-zinc-800"
          }`}
      >
        {/* Drag Hint Banner on Hover */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 to-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity" />

        <div>
          {/* Header Row */}
          <div className="flex items-start justify-between mb-3.5 gap-2">
            <Link href={targetHref} className="flex items-center gap-3.5 flex-1 min-w-0">
              <div className="px-3 h-10 min-w-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center font-black text-zinc-900 dark:text-zinc-100 text-base group-hover:bg-purple-600 group-hover:text-white dark:group-hover:bg-purple-500 transition-colors shrink-0 shadow-xs">
                {avatarLabel}
              </div>
              <div className="truncate">
                <h3 className="font-black text-zinc-900 dark:text-zinc-100 text-3xl group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors truncate tracking-tight">
                  {combinedLabel}
                </h3>
                {table.waiter && (
                  <p className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5 truncate font-medium">
                    <Users className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    {table.waiter}
                  </p>
                )}
              </div>
            </Link>

            <div className="flex flex-col items-end gap-1 shrink-0">
              <TableStatusBadge status={table.status} />

              {/* Action Buttons: Historial & Desagrupar */}
              <div className="flex items-center gap-1 mt-1">
                <Link
                  href={`/dashboard/tables/${table.id}/history`}
                  onClick={(e) => {
                    e.stopPropagation()
                  }}
                  className="p-1 rounded-lg bg-zinc-100 hover:bg-purple-100 dark:bg-zinc-800 dark:hover:bg-purple-950 text-zinc-500 hover:text-purple-700 dark:hover:text-purple-300 transition-colors cursor-pointer"
                  title="Ver Historial de Ventas"
                >
                  <History className="w-3.5 h-3.5" />
                </Link>

                {(hasJoinedTables || isJoinedChild) && onUncombineClick && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      onUncombineClick(table)
                    }}
                    className="p-1 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-950 dark:hover:bg-amber-900 text-amber-800 dark:text-amber-300 transition-colors cursor-pointer"
                    title="Desagrupar mesa"
                  >
                    <Unlink className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Grouped Table Badges */}
          {hasJoinedTables && (
            <div className="mb-3">
              <Badge
                variant="secondary"
                className="bg-amber-50 text-amber-900 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900/60 text-[11px] font-extrabold gap-1 w-full justify-between py-1"
              >
                <span className="flex items-center gap-1">
                  <Layers className="w-3 h-3 text-amber-600" />
                  Combinada con: {table.joinedTables!.map((j) => `Mesa ${j.label}`).join(", ")}
                </span>
                {onUncombineClick && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      onUncombineClick(table)
                    }}
                    className="underline text-[10px] hover:text-amber-700 font-black cursor-pointer"
                  >
                    Desagrupar
                  </button>
                )}
              </Badge>
            </div>
          )}
        </div>

        {/* Footer info & Link Action */}
        <Link href={targetHref} className="block pt-3 border-t border-zinc-100 dark:border-zinc-800/60 text-xs text-zinc-500">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {elapsed ? (
                <span className="flex items-center gap-1 text-zinc-600 dark:text-zinc-400 font-semibold">
                  <Clock className="w-3.5 h-3.5 text-zinc-400" />
                  {elapsed}
                </span>
              ) : (
                <span className="text-[11px] text-zinc-400">Sin consumo activo</span>
              )}
            </div>

            <div className="flex items-center gap-1.5 font-medium">
              {roundsCount > 0 && (
                <Badge variant="secondary" className="text-[10px] py-0.5 bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 font-bold">
                  {roundsCount} {roundsCount === 1 ? "ronda" : "rondas"}
                </Badge>
              )}
              {draftLinesCount > 0 && (
                <Badge variant="warning" className="text-[10px] py-0.5 font-bold">
                  +{draftLinesCount} borrador
                </Badge>
              )}
              <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>
        </Link>
      </Card>
    </div>
  )
}
