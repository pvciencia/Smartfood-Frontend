import React, { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@/lib/validations/zod-resolver"
import {
  X,
  Plus,
  Trash2,
  Send,
  Banknote,
  UserCheck,
  ShieldCheck,
} from "lucide-react"
import { Table, TableOrder, Product } from "@/types/table"
import {
  assignWaiterSchema,
  AssignWaiterFormValues,
  paymentSchema,
  PaymentFormValues,
} from "@/lib/validations/table.schema"
import { TableStatusBadge } from "./table-status-badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/app/auth/useAuth"
import { useCatalog } from "@/app/dashboard/products/useCatalog"

interface TableOrderModalProps {
  table: Table
  order?: TableOrder
  onClose: () => void
  onOpenTable: (waiter: string) => void
  onAddProduct: (product: Product, qty: number, notes?: string) => void
  onUpdateQty: (lineId: string, delta: number) => void
  onRemoveLine: (lineId: string) => void
  onConfirmRound: () => void
  onCloseOrder: (payment: PaymentFormValues) => void
}

export const TableOrderModal: React.FC<TableOrderModalProps> = ({
  table,
  order,
  onClose,
  onOpenTable,
  onAddProduct,
  onUpdateQty,
  onRemoveLine,
  onConfirmRound,
  onCloseOrder,
}) => {
  const [activeTab, setActiveTab] = useState<"order" | "payment">("order")
  const [selectedCategory, setSelectedCategory] = useState<string>("Platos")

  const { products: catalogProducts, fetchCatalog } = useCatalog()
  const { token, user } = useAuth()

  useEffect(() => {
    if (token) {
      fetchCatalog(token)
    }
  }, [token, fetchCatalog])

  const loggedInUserName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || user.email
    : ""

  // React Hook Form for Waiter Assignment validated by Zod schema from lib/
  const waiterForm = useForm<AssignWaiterFormValues>({
    resolver: zodResolver(assignWaiterSchema),
    defaultValues: { waiterName: table.waiter || loggedInUserName || "" },
  })

  useEffect(() => {
    const nameToUse = table.waiter || loggedInUserName || ""
    waiterForm.setValue("waiterName", nameToUse)
  }, [table.waiter, loggedInUserName, waiterForm])

  // React Hook Form for Payment validated by Zod schema from lib/
  const paymentForm = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: { method: "efectivo" },
  })

  const allCommittedLines = order?.rounds.flatMap((r) => r.lines) || []
  const draftLines = order?.draftLines || []

  const subtotalCommitted = allCommittedLines.reduce(
    (acc, l) => acc + l.price * l.qty,
    0,
  )
  const subtotalDraft = draftLines.reduce((acc, l) => acc + l.price * l.qty, 0)
  const totalAmount = subtotalCommitted + subtotalDraft

  const categories = Array.from(new Set(catalogProducts.map((p) => p.category)))
  const filteredProducts = catalogProducts.filter(
    (p) => p.category === selectedCategory,
  )

  const handleWaiterSubmit = (data: AssignWaiterFormValues) => {
    onOpenTable(data.waiterName)
  }

  const handlePaymentSubmit = (data: PaymentFormValues) => {
    onCloseOrder(data)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-800/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 flex items-center justify-center font-bold text-lg">
              {table.label}
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                Mesa {table.label}
                <TableStatusBadge status={table.status} />
              </h2>
              {table.waiter && (
                <p className="text-xs text-zinc-500">
                  Garzón asignado: {table.waiter}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* If table is free -> Show Waiter Assignment Form */}
        {table.status === "libre" ? (
          <form
            onSubmit={waiterForm.handleSubmit(handleWaiterSubmit)}
            className="p-8 max-w-md mx-auto w-full space-y-6"
          >
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-emerald-500/10 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <UserCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Abrir Mesa {table.label}
              </h3>
              <p className="text-xs text-zinc-500">
                Ingrese el nombre del mozo o garzón responsable para aperturar la
                mesa.
              </p>
            </div>

            <div>
              <Label>Nombre del Mozo / Garzón</Label>
              <Input
                type="text"
                placeholder="Ej. Carlos Mendoza"
                {...waiterForm.register("waiterName")}
              />
              {waiterForm.formState.errors.waiterName && (
                <p className="text-xs text-rose-500 mt-1">
                  {waiterForm.formState.errors.waiterName.message}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full py-3">
              Abrir Mesa y Tomar Comanda
            </Button>
          </form>
        ) : (
          /* Table Active -> Show Order & Billing interface */
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
            {/* Catalog & Tabs (Left Side) */}
            <div className="flex-1 p-6 border-r border-zinc-100 dark:border-zinc-800 overflow-y-auto space-y-4">
              {/* Category tabs */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-all ${
                      selectedCategory === cat
                        ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                        : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Products list */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredProducts.map((prod) => (
                  <div
                    key={prod.id}
                    onClick={() => onAddProduct(prod, 1)}
                    className="p-3 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:border-zinc-400 dark:hover:border-zinc-600 cursor-pointer flex items-center justify-between group transition-all"
                  >
                    <div>
                      <h4 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {prod.name}
                      </h4>
                      <p className="text-xs text-zinc-500 font-semibold mt-0.5">
                        S/ {prod.price.toFixed(2)}
                      </p>
                    </div>
                    <button className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 group-hover:bg-zinc-900 group-hover:text-white dark:group-hover:bg-zinc-100 dark:group-hover:text-zinc-900 flex items-center justify-center transition-all">
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Current Order Summary & Checkout (Right Side) */}
            <div className="w-full md:w-96 p-6 bg-zinc-50/50 dark:bg-zinc-900/50 flex flex-col justify-between overflow-y-auto">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
                  <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">
                    Resumen de Comanda
                  </h3>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setActiveTab("order")}
                      className={`px-3 py-1 rounded-lg text-xs font-medium ${
                        activeTab === "order"
                          ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                          : "text-zinc-500 hover:text-zinc-900"
                      }`}
                    >
                      Pedido
                    </button>
                    <button
                      onClick={() => setActiveTab("payment")}
                      className={`px-3 py-1 rounded-lg text-xs font-medium ${
                        activeTab === "payment"
                          ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                          : "text-zinc-500 hover:text-zinc-900"
                      }`}
                    >
                      Cobrar
                    </button>
                  </div>
                </div>

                {activeTab === "order" ? (
                  <div className="space-y-4">
                    {/* Draft items */}
                    {draftLines.length > 0 && (
                      <div>
                        <span className="text-[11px] font-semibold text-amber-600 uppercase tracking-wider block mb-2">
                          Borrador (Pendiente enviar a cocina)
                        </span>
                        <div className="space-y-2">
                          {draftLines.map((line) => (
                            <div
                              key={line.id}
                              className="flex items-center justify-between bg-amber-50 dark:bg-amber-950/30 p-2.5 rounded-lg border border-amber-200/50 text-xs"
                            >
                              <div className="flex-1 pr-2">
                                <p className="font-medium text-zinc-900 dark:text-zinc-100">
                                  {line.name}
                                </p>
                                <p className="text-[11px] text-zinc-500">
                                  S/ {(line.price * line.qty).toFixed(2)}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => onUpdateQty(line.id, -1)}
                                  className="w-5 h-5 rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center font-bold"
                                >
                                  -
                                </button>
                                <span className="w-5 text-center font-semibold">
                                  {line.qty}
                                </span>
                                <button
                                  onClick={() => onUpdateQty(line.id, 1)}
                                  className="w-5 h-5 rounded bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center font-bold"
                                >
                                  +
                                </button>
                                <button
                                  onClick={() => onRemoveLine(line.id)}
                                  className="text-rose-500 hover:text-rose-700 ml-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Confirmed / Sent rounds */}
                    {allCommittedLines.length > 0 && (
                      <div>
                        <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block mb-2">
                          Enviado a cocina
                        </span>
                        <div className="space-y-2">
                          {allCommittedLines.map((line, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between text-xs py-1 border-b border-zinc-100 dark:border-zinc-800"
                            >
                              <span className="text-zinc-700 dark:text-zinc-300">
                                {line.qty}x {line.name}
                              </span>
                              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                                S/ {(line.price * line.qty).toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {draftLines.length === 0 && allCommittedLines.length === 0 && (
                      <p className="text-xs text-zinc-400 text-center py-6">
                        No hay productos en la comanda.
                      </p>
                    )}
                  </div>
                ) : (
                  /* Payment Form */
                  <form
                    onSubmit={paymentForm.handleSubmit(handlePaymentSubmit)}
                    className="space-y-4"
                  >
                    <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block">
                      Método de Pago
                    </span>

                    <div className="grid grid-cols-3 gap-2">
                      {(["efectivo", "yape", "plin"] as const).map((method) => (
                        <label
                          key={method}
                          className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-medium cursor-pointer transition-all ${
                            paymentForm.watch("method") === method
                              ? "bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900"
                              : "bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700"
                          }`}
                        >
                          <input
                            type="radio"
                            value={method}
                            {...paymentForm.register("method")}
                            className="sr-only"
                          />
                          <Banknote className="w-4 h-4 mb-1" />
                          <span className="capitalize">{method}</span>
                        </label>
                      ))}
                    </div>

                    {paymentForm.watch("method") !== "efectivo" && (
                      <div>
                        <Label>Código de referencia / operación</Label>
                        <Input
                          type="text"
                          placeholder="Ej. 984123"
                          {...paymentForm.register("reference")}
                        />
                      </div>
                    )}

                    <div className="p-3 bg-zinc-100 dark:bg-zinc-800 rounded-xl space-y-1 text-xs">
                      <div className="flex justify-between text-zinc-500">
                        <span>Total a pagar:</span>
                        <span className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
                          S/ {totalAmount.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      disabled={totalAmount <= 0}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-700 gap-2"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Confirmar Pago y Cerrar Mesa
                    </Button>
                  </form>
                )}
              </div>

              {/* Bottom Actions for Order Mode */}
              {activeTab === "order" && (
                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
                  <div className="flex justify-between items-center text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    <span>Total:</span>
                    <span>S/ {totalAmount.toFixed(2)}</span>
                  </div>

                  {draftLines.length > 0 && (
                    <Button
                      onClick={onConfirmRound}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600 dark:text-white dark:hover:bg-indigo-700 gap-2"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Enviar comanda a cocina
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
