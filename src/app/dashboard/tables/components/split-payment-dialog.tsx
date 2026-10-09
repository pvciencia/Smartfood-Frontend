"use client"

import React, { useState, useEffect } from "react"
import {
  Coins,
  DollarSign,
  ArrowRight,
  Calculator,
  Percent,
  Check,
  X,
  Sparkles,
} from "lucide-react"
import { Dialog, DialogHeader } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface SplitPaymentDialogProps {
  isOpen: boolean
  onClose: () => void
  totalAmount: number
  alreadyPaid: number
  remainingBalance: number
  onConfirmSplit: (amountToPay: number) => void
}

export const SplitPaymentDialog: React.FC<SplitPaymentDialogProps> = ({
  isOpen,
  onClose,
  totalAmount,
  alreadyPaid,
  remainingBalance,
  onConfirmSplit,
}) => {
  const [inputAmount, setInputAmount] = useState<string>("")
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) {
      // Sugerir la mitad del saldo restante por defecto, o el saldo completo si es bajo
      const defaultSuggested =
        remainingBalance > 1 ? (remainingBalance / 2).toFixed(2) : remainingBalance.toFixed(2)
      setInputAmount(defaultSuggested)
      setErrorMsg(null)
    }
  }, [isOpen, remainingBalance])

  if (!isOpen) return null

  const parsedAmount = parseFloat(inputAmount) || 0
  const afterBalance = Math.max(0, remainingBalance - parsedAmount)
  const isValid = parsedAmount > 0 && parsedAmount <= remainingBalance + 0.009

  const handleApplySplit = (e?: React.FormEvent) => {
    if (e) e.preventDefault()

    if (parsedAmount <= 0) {
      setErrorMsg("Ingresa un monto mayor a S/ 0.00")
      return
    }

    if (parsedAmount > remainingBalance + 0.009) {
      setErrorMsg(
        `El monto no puede exceder el saldo pendiente (S/ ${remainingBalance.toFixed(2)})`
      )
      return
    }

    setErrorMsg(null)
    onConfirmSplit(parsedAmount)
    onClose()
  }

  return (
    <Dialog isOpen={isOpen} onClose={onClose} className="max-w-md">
      <DialogHeader
        title="Dividir Pago del Pedido"
        description="Indica cuánto de la cuenta se cobrará en esta transacción."
        onClose={onClose}
      />

      <form onSubmit={handleApplySplit} className="p-6 space-y-5">
        {/* Status Breakdown Box */}
        <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 text-xs">
          <div>
            <span className="text-[10px] uppercase font-bold text-zinc-400 block">
              Total de la Mesa
            </span>
            <span className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
              S/ {totalAmount.toFixed(2)}
            </span>
          </div>

          <div>
            <span className="text-[10px] uppercase font-bold text-[#874800] dark:text-[#F39200] block">
              Saldo Pendiente
            </span>
            <span className="text-sm font-black text-[#874800] dark:text-[#F39200]">
              S/ {remainingBalance.toFixed(2)}
            </span>
          </div>

          {alreadyPaid > 0 && (
            <div className="col-span-2 pt-2 border-t border-[#E5DFD3] dark:border-zinc-700 flex justify-between items-center text-[11px]">
              <span className="text-zinc-500 font-medium">Ya cobrado previamente:</span>
              <span className="font-bold text-[#059669] dark:text-emerald-400">
                S/ {alreadyPaid.toFixed(2)}
              </span>
            </div>
          )}
        </div>

        {/* Input Amount Section */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
            Monto a Cobrar en este Pago (S/):
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-base text-zinc-400">
              S/
            </span>
            <Input
              type="number"
              step="0.10"
              min="0.10"
              max={remainingBalance}
              autoFocus
              value={inputAmount}
              onChange={(e) => {
                setInputAmount(e.target.value)
                setErrorMsg(null)
              }}
              placeholder="0.00"
              className="pl-11 text-xl font-black h-13 bg-white dark:bg-zinc-900 border-[#E5DFD3] dark:border-zinc-700 focus:border-[#F39200] focus:ring-[#F39200]/25 rounded-2xl"
            />
          </div>
          {errorMsg && (
            <p className="text-xs font-bold text-rose-500 flex items-center gap-1">
              • {errorMsg}
            </p>
          )}
        </div>

        {/* Balance After Preview */}
        {isValid && (
          <div className="p-3 bg-[#F8F5EE] dark:bg-zinc-800/60 border border-[#E5DFD3] dark:border-zinc-700 rounded-2xl flex items-center justify-between text-xs font-medium">
            <span className="text-zinc-600 dark:text-zinc-400">
              Quedará pendiente por cobrar:
            </span>
            <span className="font-black text-[#874800] dark:text-[#F39200]">
              S/ {afterBalance.toFixed(2)}
            </span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-xl font-bold text-xs h-11 cursor-pointer"
          >
            Cancelar
          </Button>

          <Button
            type="submit"
            disabled={!isValid}
            className="bg-[#F39200] hover:bg-[#D97706] text-white font-extrabold text-xs h-11 rounded-xl shadow-md shadow-[#F39200]/20 gap-2 cursor-pointer transition-all"
          >
            <span>Continuar</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
