"use client"

import React from "react"
import {
  Users,
  Send,
  CreditCard,
  Trash2,
  Plus,
  Minus,
  Printer,
  UserCheck,
  FileText,
} from "lucide-react"
import { Table, TableOrder } from "@/types/table"
import { TableStatusBadge } from "./table-status-badge"
import { Button } from "@/components/ui/button"
import { printComandaTicket } from "../utils/print-ticket"
import { useAuth } from "@/app/auth/useAuth"
import { useCatalog } from "@/app/dashboard/products/useCatalog"
import { calculateRoundPricing } from "../utils/menu-pricing"
import { getMenuSettingsApi } from "@/app/dashboard/menu/api"
import { Sparkles, Utensils } from "lucide-react"

interface OrderSummarySidebarProps {
  table: Table
  order?: TableOrder
  onOpenTable: (waiter: string) => void
  onUpdateQty: (lineId: string, delta: number) => void
  onRemoveLine: (lineId: string) => void
  onConfirmRound: (dailyMenuPrice?: number) => void
  onOpenPayment: () => void
  onAddMoreClick?: () => void
  submitButtonText?: string
  showCobrarButton?: boolean
}

export const OrderSummarySidebar: React.FC<OrderSummarySidebarProps> = ({
  table,
  order,
  onOpenTable,
  onUpdateQty,
  onRemoveLine,
  onConfirmRound,
  onOpenPayment,
  onAddMoreClick,
  submitButtonText,
  showCobrarButton = false,
}) => {
  const { token, user } = useAuth()
  const { products: catalogProducts } = useCatalog()
  const [dailyMenuPrice, setDailyMenuPrice] = React.useState<number>(15.0)

  React.useEffect(() => {
    if (token) {
      getMenuSettingsApi(token)
        .then((res) => {
          if (res && typeof res.dailyMenuPrice === "number") {
            setDailyMenuPrice(res.dailyMenuPrice)
          }
        })
        .catch(() => {})
    }
  }, [token])

  const loggedInUserName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.email
    : "Garzón"

  const activeWaiter = table.waiter || loggedInUserName

  const rounds = order?.rounds || []
  const rawDraftLines = order?.draftLines || []

  // Calcular precios de menú para el borrador de la nueva ronda
  const pricingResult = React.useMemo(() => {
    return calculateRoundPricing(rawDraftLines, catalogProducts, dailyMenuPrice)
  }, [rawDraftLines, catalogProducts, dailyMenuPrice])

  const calculatedDraftLines = pricingResult.lines

  // Calculate totals
  const subtotalCommitted = rounds.reduce((sum, r) => {
    return sum + r.lines.reduce((lSum, l) => lSum + l.price * l.qty, 0)
  }, 0)
  const subtotalDraft = pricingResult.subtotalDraft
  const totalAmount = subtotalCommitted + subtotalDraft

  const nextRoundNum = rounds.length + 1
  const defaultSubmitText = `Enviar Ronda ${nextRoundNum}`

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 flex flex-col justify-between h-full shadow-sm">
      {/* Sidebar Header */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white font-black text-lg flex items-center justify-center shadow-xs">
              {table.label}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-zinc-900 dark:text-zinc-100 text-base">
                  PEDIDO
                </h2>
                {rounds.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                    {rounds.length} {rounds.length === 1 ? "ronda" : "rondas"}
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mt-0.5 font-medium">
                <UserCheck className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                Mesa atendida por: <span className="font-bold text-zinc-800 dark:text-zinc-200">{activeWaiter}</span>
              </p>
            </div>
          </div>
          <TableStatusBadge status={table.status} />
        </div>

        {/* Add More button if provided (e.g. on mobile view) */}
        {onAddMoreClick && (
          <button
            type="button"
            onClick={onAddMoreClick}
            className="w-full py-2.5 px-4 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 text-xs font-extrabold flex items-center justify-center gap-2 hover:bg-purple-100 transition-all cursor-pointer shadow-xs active:scale-98"
          >
            <Plus className="w-4 h-4" />
            <span>+ Agregar más productos</span>
          </button>
        )}

        {/* Order items list */}
        <div className="space-y-5">
          {/* Past Rounds List */}
          {rounds.length > 0 && (
            <div className="space-y-3">
              {rounds.map((r, idx) => (
                <div
                  key={r.id || idx}
                  className="border border-zinc-100 dark:border-zinc-800 rounded-xl overflow-hidden text-xs bg-zinc-50/50 dark:bg-zinc-800/20"
                >
                  <div className="px-3 py-2 bg-zinc-100/70 dark:bg-zinc-800/60 flex items-center justify-between font-medium text-zinc-500">
                    <span className="font-bold text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                      RONDA {idx + 1} · #{r.comandaNum || 1000 + idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        printComandaTicket(
                          r,
                          idx + 1,
                          table.label,
                          activeWaiter
                        )
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100"
                    >
                      <Printer className="w-3 h-3" /> Imprimir
                    </button>
                  </div>

                  <div className="p-3 space-y-2.5">
                    {r.lines.map((l, lIdx) => (
                      <div
                        key={l.id || lIdx}
                        className="border-b border-zinc-100 dark:border-zinc-800/40 last:border-0 pb-2 last:pb-0 text-zinc-800 dark:text-zinc-200"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 flex-1 min-w-0">
                            <span className="font-bold text-purple-600 dark:text-purple-400">
                              {l.qty}x
                            </span>
                            <span className="font-bold truncate">
                              {l.name}
                            </span>
                            {l.isMenu && (
                              <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                                Menú
                              </span>
                            )}
                          </div>
                          <span className="font-semibold text-zinc-500 ml-2 shrink-0">
                            S/ {(l.price * l.qty).toFixed(2)}
                          </span>
                        </div>

                        {l.dishEntry && l.dishMain && (
                          <div className="text-[11px] pl-5 mt-1 text-zinc-600 dark:text-zinc-400 space-y-0.5">
                            <div className="flex items-center gap-1">
                              <span className="text-amber-600 font-bold">• Entrada:</span>
                              <span className="font-medium text-zinc-700 dark:text-zinc-300">{l.dishEntry}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-purple-600 font-bold">• Fondo:</span>
                              <span className="font-medium text-zinc-700 dark:text-zinc-300">{l.dishMain}</span>
                            </div>
                          </div>
                        )}

                        {l.notes && (
                          <div className="text-[10px] pl-5 mt-0.5 text-zinc-400 italic">
                            Nota: {l.notes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Current New Round Section */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                NUEVA RONDA
              </span>
              <span className="text-[11px] font-semibold text-zinc-500">
                {calculatedDraftLines.length} ítems
              </span>
            </div>

            {/* Banner de Menús aplicados */}
            {pricingResult.totalMenus > 0 && (
              <div className="mb-2 p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl text-[11px] font-bold text-amber-800 dark:text-amber-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  {pricingResult.totalMenus}{" "}
                  {pricingResult.totalMenus === 1 ? "Menú completo (S/ " : "Menús completos (S/ "}
                  {dailyMenuPrice.toFixed(2)} c/u)
                </span>
              </div>
            )}

            {calculatedDraftLines.length > 0 ? (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {calculatedDraftLines.map((line) => (
                  <div
                    key={line.id}
                    className={`p-3 rounded-xl text-xs flex flex-col gap-2 transition-all ${
                      line.isMenuPair
                        ? "bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40"
                        : "bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-900/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 flex-1 min-w-0">
                        <div className="flex items-center gap-1 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 p-0.5 rounded-lg shrink-0 mt-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(line.id, -1)}
                            className="w-6 h-6 rounded bg-zinc-100 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200 flex items-center justify-center font-bold hover:bg-zinc-200 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center font-bold text-zinc-900 dark:text-zinc-100">
                            {line.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(line.id, 1)}
                            className="w-6 h-6 rounded bg-purple-600 text-white flex items-center justify-center font-bold hover:bg-purple-700 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="font-bold text-zinc-900 dark:text-zinc-100 truncate">
                              {line.name}
                            </p>
                            {line.isMenuPair && line.isFondo && (
                              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                                ⭐ Menú ({line.matchedQty}x)
                              </span>
                            )}
                            {line.isMenuPair && line.isEntry && (
                              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                Entrada Menú (S/ 0.00)
                              </span>
                            )}
                          </div>

                          {/* Detalle de precios */}
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium mt-0.5">
                            {line.isMenuPair && line.isEntry ? (
                              line.unmatchedQty > 0 ? (
                                <span>
                                  {line.matchedQty}x Menú (S/ 0.00) + {line.unmatchedQty}x Extra (S/ {line.regularPrice.toFixed(2)})
                                </span>
                              ) : (
                                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                  Incluida en Menú
                                </span>
                              )
                            ) : line.isMenuPair && line.isFondo ? (
                              line.unmatchedQty > 0 ? (
                                <span>
                                  {line.matchedQty}x Menú (S/ {dailyMenuPrice.toFixed(2)}) + {line.unmatchedQty}x Individual (S/ {line.regularPrice.toFixed(2)})
                                </span>
                              ) : (
                                <span>Menú: S/ {dailyMenuPrice.toFixed(2)} c/u</span>
                              )
                            ) : (
                              <span>S/ {line.regularPrice.toFixed(2)} c/u</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-extrabold text-purple-700 dark:text-purple-300 text-sm block">
                          S/ {line.subtotal.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveLine(line.id)}
                          className="text-zinc-400 hover:text-rose-500 transition-colors inline-block mt-1 cursor-pointer"
                          title="Eliminar del pedido"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Optional note indicator */}
                    {line.notes && (
                      <div className="text-[10px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 bg-white/60 dark:bg-zinc-900/60 px-2 py-1 rounded-lg border border-purple-100 dark:border-purple-900/40">
                        <FileText className="w-3 h-3 text-purple-500 shrink-0" />
                        <span className="truncate">{line.notes}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center">
                <p className="text-xs text-zinc-400 font-medium">
                  Haz clic en los productos o arma un Menú para agregarlos a esta nueva ronda.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Financial Breakdown & Action Buttons */}
      <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-4 mt-6">
        <div className="space-y-1.5 text-xs">
          {subtotalCommitted > 0 && (
            <div className="flex justify-between text-zinc-500 font-medium">
              <span className="uppercase tracking-wider text-[10px] font-bold">
                ACUMULADO:
              </span>
              <span className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
                S/ {subtotalCommitted.toFixed(2)}
              </span>
            </div>
          )}

          <div className="flex justify-between items-center pt-1">
            <span className="uppercase tracking-wider text-[10px] font-bold text-purple-700 dark:text-purple-300">
              ESTA RONDA:
            </span>
            <span className="font-black text-purple-700 dark:text-purple-300 text-base">
              S/ {subtotalDraft.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          {/* Primary Submit Action (Enviar Ronda X) */}
          <Button
            onClick={() => onConfirmRound(dailyMenuPrice)}
            disabled={rawDraftLines.length === 0}
            className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs rounded-2xl shadow-md gap-2 disabled:opacity-50 transition-all cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {submitButtonText || defaultSubmitText}
          </Button>

          {/* Payment Button - ONLY rendered if showCobrarButton is true */}
          {showCobrarButton && (
            <Button
              onClick={onOpenPayment}
              disabled={totalAmount <= 0}
              variant="outline"
              className="w-full py-2.5 text-emerald-600 border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 dark:border-emerald-800 font-bold text-xs rounded-2xl gap-2 disabled:opacity-50 cursor-pointer"
            >
              <CreditCard className="w-3.5 h-3.5" />
              Cobrar Mesa (Total: S/ {totalAmount.toFixed(2)})
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
