"use client"

import React, { useState, useEffect, useMemo } from "react"
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  Package,
  AlertCircle,
  Tag,
  Boxes,
  RotateCcw,
  Sparkles,
  ArrowRight,
} from "lucide-react"
import { toast } from "sonner"
import { useCatalog } from "@/app/dashboard/products/useCatalog"
import { useAuth } from "@/app/auth/useAuth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PosCheckoutModal, CartItem } from "../components/pos-checkout-modal"

export default function StorePosPage() {
  const { token } = useAuth()
  const {
    products,
    categoryEntities,
    fetchCatalog,
    updateStockAsync,
  } = useCatalog()

  useEffect(() => {
    if (token) {
      fetchCatalog(token)
    }
  }, [token, fetchCatalog])

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([])
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false)

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")

  // Filter only Bodega products and categories
  const bodegaCategoryEntities = categoryEntities.filter((c) => c.isBodega)
  const bodegaCategories = bodegaCategoryEntities.map((c) => c.name)

  const bodegaProducts = useMemo(() => {
    return products.filter((p) => {
      const catEntity = categoryEntities.find((c) => c.name === p.category)
      return !!catEntity?.isBodega
    })
  }, [products, categoryEntities])

  // Filtered by search & category
  const filteredProducts = useMemo(() => {
    return bodegaProducts.filter((prod) => {
      const matchesCategory =
        selectedCategory === "all" || prod.category === selectedCategory
      const matchesSearch =
        prod.name.toLowerCase().includes(searchTerm.toLowerCase().trim()) ||
        prod.category.toLowerCase().includes(searchTerm.toLowerCase().trim())
      return matchesCategory && matchesSearch
    })
  }, [bodegaProducts, selectedCategory, searchTerm])

  // Cart Handlers
  const addToCart = (product: (typeof bodegaProducts)[0]) => {
    const currentStock = product.stock ?? 0
    if (currentStock <= 0) {
      toast.error(`"${product.name}" no tiene stock disponible.`)
      return
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id)
      if (existing) {
        if (existing.qty >= currentStock) {
          toast.warning(`No puedes agregar más de ${currentStock} unidades (límite de stock).`)
          return prev
        }
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        )
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: Number(product.price) || 0,
          qty: 1,
          stock: currentStock,
        },
      ]
    })
  }

  const updateCartQty = (id: string | number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.qty + delta
            if (newQty > item.stock) {
              toast.warning(`Stock máximo disponible: ${item.stock} unidades.`)
              return item
            }
            return newQty > 0 ? { ...item, qty: newQty } : null
          }
          return item
        })
        .filter(Boolean) as CartItem[]
    )
  }

  const removeFromCart = (id: string | number) => {
    setCart((prev) => prev.filter((item) => item.id !== id))
  }

  const clearCart = () => {
    setCart([])
  }

  const totalAmount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  }, [cart])

  const totalItemsCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.qty, 0)
  }, [cart])

  // Post-sale stock decrement
  const handleSaleSuccess = async () => {
    if (token) {
      // Decrement stock for each sold product
      for (const item of cart) {
        await updateStockAsync(token, item.id, -item.qty)
      }
      toast.success("Venta completada y stock actualizado")
      await fetchCatalog(token)
    }
    clearCart()
    setIsMobileCartOpen(false)
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-5 max-w-[1500px] mx-auto pb-24 lg:pb-8">
      {/* 1. Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            <span>Punto de Venta de Bodega (Mostrador)</span>
          </h1>
          <p className="text-xs text-zinc-500 font-medium">
            Venta rápida directa de golosinas, bebidas y artículos de mostrador
          </p>
        </div>

        {cart.length > 0 && (
          <Button
            type="button"
            variant="outline"
            onClick={clearCart}
            className="rounded-xl border-zinc-200 dark:border-zinc-800 text-xs font-bold gap-1.5 text-zinc-600 dark:text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Limpiar Venta</span>
          </Button>
        )}
      </div>

      {/* 2. Main 2-Column POS Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT / CENTER: Products Grid & Filter (Col 1 to 8) */}
        <div className="lg:col-span-8 space-y-4">
          {/* Full-Width Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <Input
              type="text"
              placeholder="Buscar producto de bodega para vender..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2.5 bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 rounded-2xl text-xs font-medium text-zinc-900 dark:text-zinc-100 shadow-2xs placeholder:text-zinc-400 w-full"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-purple-600 text-white shadow-sm shadow-purple-600/20"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              }`}
            >
              Todos ({bodegaProducts.length})
            </button>

            {bodegaCategories.map((cat) => {
              const count = bodegaProducts.filter((p) => p.category === cat).length
              const isSelected = selectedCategory === cat

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    isSelected
                      ? "bg-purple-600 text-white shadow-sm shadow-purple-600/20"
                      : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                  }`}
                >
                  {cat} ({count})
                </button>
              )
            })}
          </div>

          {/* Touch-Friendly Products Grid */}
          {filteredProducts.length === 0 ? (
            <div className="text-center py-20 bg-white dark:bg-zinc-900 rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-800 space-y-2">
              <AlertCircle className="w-8 h-8 text-zinc-400 mx-auto" />
              <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                No hay productos disponibles en esta categoría.
              </p>
              <p className="text-xs text-zinc-400">
                Registra productos en la pestaña "Inventario y Stock" para venderlos aquí.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredProducts.map((prod) => {
                const stock = prod.stock ?? 0
                const isOutOfStock = stock <= 0
                const cartQty = cart.find((it) => it.id === prod.id)?.qty || 0

                return (
                  <button
                    key={prod.id}
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => addToCart(prod)}
                    className={`relative p-3.5 sm:p-4 rounded-3xl border text-left transition-all flex flex-col justify-between h-36 select-none ${
                      isOutOfStock
                        ? "opacity-50 bg-zinc-100 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-800 cursor-not-allowed"
                        : "bg-white dark:bg-zinc-900 border-zinc-200/90 dark:border-zinc-800 hover:border-purple-500 hover:shadow-md hover:shadow-purple-600/10 cursor-pointer active:scale-[0.97]"
                    }`}
                  >
                    {/* Badge Category & Cart Indicator */}
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span className="text-[10px] font-bold text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full truncate">
                        {prod.category}
                      </span>
                      {cartQty > 0 && (
                        <span className="w-5 h-5 rounded-full bg-purple-600 text-white font-black text-[10px] flex items-center justify-center shrink-0 shadow-sm animate-in zoom-in-50">
                          {cartQty}
                        </span>
                      )}
                    </div>

                    {/* Product Name */}
                    <p className="font-extrabold text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 line-clamp-2 leading-tight">
                      {prod.name}
                    </p>

                    {/* Price & Stock info */}
                    <div className="flex items-center justify-between w-full pt-1 border-t border-zinc-100 dark:border-zinc-800/60">
                      <span className="font-black text-sm text-purple-700 dark:text-purple-400">
                        S/ {(Number(prod.price) || 0).toFixed(2)}
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          isOutOfStock
                            ? "text-rose-600 dark:text-rose-400"
                            : stock <= 3
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-zinc-400"
                        }`}
                      >
                        {isOutOfStock ? "Agotado" : `${stock} u.`}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* RIGHT: Cart / Order Sidebar (Desktop lg:col-span-4) */}
        <div className="hidden lg:block lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col justify-between h-[calc(100vh-180px)] sticky top-6">
            {/* Cart Header */}
            <div className="space-y-3 flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-purple-600" />
                  <h3 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
                    Venta en Curso
                  </h3>
                </div>
                <span className="text-xs font-bold text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2.5 py-0.5 rounded-full">
                  {totalItemsCount} {totalItemsCount === 1 ? "ítem" : "ítems"}
                </span>
              </div>

              {/* Items List */}
              <div className="space-y-2 overflow-y-auto pr-1 flex-1 scrollbar-thin">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-400 space-y-2">
                    <Package className="w-10 h-10 stroke-1" />
                    <p className="text-xs font-semibold">El carrito está vacío</p>
                    <p className="text-[11px]">Toca los productos a la izquierda para agregarlos a la venta.</p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800/80 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-extrabold text-xs text-zinc-900 dark:text-zinc-100 line-clamp-1">
                          {item.name}
                        </span>
                        <span className="font-black text-xs text-purple-700 dark:text-purple-400 shrink-0">
                          S/ {(item.price * item.qty).toFixed(2)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-zinc-400">
                        <span>S/ {item.price.toFixed(2)} c/u</span>

                        {/* Controls */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, -1)}
                            className="w-6 h-6 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 flex items-center justify-center hover:bg-rose-50 hover:text-rose-600 transition-all cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>

                          <span className="w-6 text-center font-black text-zinc-900 dark:text-zinc-100 text-xs">
                            {item.qty}
                          </span>

                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, 1)}
                            className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center hover:bg-purple-700 transition-all cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>

                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            className="p-1 text-zinc-400 hover:text-rose-600 transition-all ml-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Cart Footer */}
            <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  Total a Pagar
                </span>
                <span className="text-2xl font-black text-zinc-900 dark:text-zinc-100">
                  S/ {totalAmount.toFixed(2)}
                </span>
              </div>

              <Button
                type="button"
                disabled={cart.length === 0}
                onClick={() => setIsCheckoutOpen(true)}
                className="w-full py-4 h-13 bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-purple-600/30 gap-2 cursor-pointer transition-all active:scale-[0.98]"
              >
                <span>Cobrar · S/ {totalAmount.toFixed(2)}</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Floating Bottom Bar */}
      {cart.length > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-40 lg:hidden">
          <button
            type="button"
            onClick={() => setIsCheckoutOpen(true)}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white p-3.5 rounded-2xl shadow-2xl flex items-center justify-between font-black text-xs sm:text-sm active:scale-95 transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs">
                {totalItemsCount}
              </span>
              <span>Cobrar Venta de Bodega</span>
            </div>
            <span className="text-base font-black">
              S/ {totalAmount.toFixed(2)} →
            </span>
          </button>
        </div>
      )}

      {/* Checkout Modal */}
      <PosCheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={cart}
        totalAmount={totalAmount}
        onSuccessSale={handleSaleSuccess}
      />
    </div>
  )
}
