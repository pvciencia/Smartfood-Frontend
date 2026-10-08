"use client"

import React, { useEffect, useState } from "react"
import {
  PackagePlus,
  Boxes,
  Tag,
  Plus,
} from "lucide-react"
import { CategoryManager } from "./components/category-manager"
import { ProductForm } from "./components/product-form"
import { ComboForm } from "./components/combo-form"
import { ProductList } from "./components/product-list"
import { useCatalog } from "./useCatalog"
import { useAuth } from "@/app/auth/useAuth"
import { Dialog, DialogHeader } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

type DesktopTab = "product" | "combo" | "category"

export default function ProductsPage() {
  const { token } = useAuth()
  const { categories, fetchCatalog } = useCatalog()

  // Desktop active tab
  const [activeDesktopTab, setActiveDesktopTab] = useState<DesktopTab>("product")

  // Modals for Mobile & Quick Actions
  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  const [isComboModalOpen, setIsComboModalOpen] = useState(false)
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false)

  // Floating Action Button speed dial state in mobile
  const [isFabOpen, setIsFabOpen] = useState(false)

  useEffect(() => {
    if (token) {
      fetchCatalog(token)
    }
  }, [token, fetchCatalog])

  const handleOpenProduct = () => {
    setActiveDesktopTab("product")
    setIsProductModalOpen(true)
    setIsFabOpen(false)
  }

  const handleOpenCombo = () => {
    setActiveDesktopTab("combo")
    setIsComboModalOpen(true)
    setIsFabOpen(false)
  }

  const handleOpenCategory = () => {
    setActiveDesktopTab("category")
    setIsCategoryModalOpen(true)
    setIsFabOpen(false)
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-[1700px] mx-auto space-y-5">
      {/* Header Area */}
      <div className="flex items-center justify-between gap-4 pb-1">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-100">
              Catálogo de Productos
            </h1>
            <span className="px-2 py-0.5 rounded-full text-xs font-black bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
              {categories.length} categorías
            </span>
          </div>
          <p className="hidden sm:block text-xs text-zinc-500 mt-1 font-medium">
            Administra los platos, bebidas, combos y categorías disponibles en la carta y servicio de mesas.
          </p>
        </div>

        {/* Action Buttons: Visible only on Desktop (lg+) */}
        <div className="hidden lg:flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleOpenProduct}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-md shadow-purple-600/20 transition-all cursor-pointer active:scale-95"
          >
            <PackagePlus className="w-4 h-4" />
            <span>+ Producto</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCombo}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-md shadow-indigo-600/20 transition-all cursor-pointer active:scale-95"
          >
            <Boxes className="w-4 h-4" />
            <span>+ Combo</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCategory}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-extrabold transition-all cursor-pointer active:scale-95"
          >
            <Tag className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span>Categorías ({categories.length})</span>
          </button>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Product List & Search Table */}
        <div className="lg:col-span-7 xl:col-span-8">
          <ProductList onManageCategories={handleOpenCategory} />
        </div>

        {/* Right Column: Desktop Tabs & Forms (Hidden on mobile to avoid long scroll, accessible via FAB & header) */}
        <div className="hidden lg:block lg:col-span-5 xl:col-span-4 space-y-4 lg:sticky lg:top-24">
          {/* Tab Navigation Pill Bar */}
          <div className="bg-zinc-100 dark:bg-zinc-800/80 p-1.5 rounded-2xl flex items-center gap-1 border border-zinc-200/80 dark:border-zinc-700/60 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveDesktopTab("product")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                activeDesktopTab === "product"
                  ? "bg-white dark:bg-zinc-900 text-purple-700 dark:text-purple-300 shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
            >
              <PackagePlus className="w-3.5 h-3.5" />
              <span>Producto</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveDesktopTab("combo")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                activeDesktopTab === "combo"
                  ? "bg-white dark:bg-zinc-900 text-indigo-700 dark:text-indigo-300 shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
            >
              <Boxes className="w-3.5 h-3.5" />
              <span>Combo</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveDesktopTab("category")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                activeDesktopTab === "category"
                  ? "bg-white dark:bg-zinc-900 text-purple-700 dark:text-purple-300 shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Categorías</span>
              <span className="text-[10px] opacity-70">({categories.length})</span>
            </button>
          </div>

          {/* Active Tab Panel Content */}
          <div className="transition-all duration-200">
            {activeDesktopTab === "product" && <ProductForm />}
            {activeDesktopTab === "combo" && <ComboForm />}
            {activeDesktopTab === "category" && <CategoryManager />}
          </div>
        </div>
      </div>

      {/* Floating Action Button (FAB) for Mobile (< lg) */}
      <div className="lg:hidden fixed bottom-6 right-6 z-40 flex flex-col items-end gap-2.5">
        {/* Speed Dial Menu Items */}
        {isFabOpen && (
          <div className="flex flex-col items-end gap-2 mb-1 animate-in fade-in slide-in-from-bottom-3 duration-200">
            {/* Action 1: New Category */}
            <button
              type="button"
              onClick={handleOpenCategory}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 text-xs font-extrabold shadow-xl border border-zinc-200 dark:border-zinc-800 cursor-pointer active:scale-95"
            >
              <Tag className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>Categorías</span>
            </button>

            {/* Action 2: New Combo */}
            <button
              type="button"
              onClick={handleOpenCombo}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-indigo-600 text-white text-xs font-extrabold shadow-xl shadow-indigo-600/30 cursor-pointer active:scale-95"
            >
              <Boxes className="w-4 h-4" />
              <span>Nuevo Combo</span>
            </button>

            {/* Action 3: New Product */}
            <button
              type="button"
              onClick={handleOpenProduct}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-purple-600 text-white text-xs font-extrabold shadow-xl shadow-purple-600/30 cursor-pointer active:scale-95"
            >
              <PackagePlus className="w-4 h-4" />
              <span>Nuevo Producto</span>
            </button>
          </div>
        )}

        {/* Main FAB Trigger Button */}
        <button
          type="button"
          onClick={() => setIsFabOpen(!isFabOpen)}
          className={`w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-transform duration-200 cursor-pointer active:scale-90 ${
            isFabOpen
              ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rotate-45"
              : "bg-purple-600 text-white shadow-purple-600/40"
          }`}
          title="Acciones rápidas de productos"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>

      {/* MODAL 1: Registrar Producto */}
      <Dialog
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        className="max-w-xl"
      >
        <DialogHeader
          title="Registrar Nuevo Producto"
          description="Añade platos, bebidas o adicionales a la carta con su categoría y precio"
          onClose={() => setIsProductModalOpen(false)}
        />
        <ProductForm
          isModal={true}
          showHeader={false}
          onSuccess={() => setIsProductModalOpen(false)}
          onCancel={() => setIsProductModalOpen(false)}
        />
      </Dialog>

      {/* MODAL 2: Registrar Combo */}
      <Dialog
        isOpen={isComboModalOpen}
        onClose={() => setIsComboModalOpen(false)}
        className="max-w-xl"
      >
        <DialogHeader
          title="Registrar Nuevo Combo"
          description="Agrupa platos y bebidas en un combo con precio promocional"
          onClose={() => setIsComboModalOpen(false)}
        />
        <ComboForm
          isModal={true}
          showHeader={false}
          onSuccess={() => setIsComboModalOpen(false)}
          onCancel={() => setIsComboModalOpen(false)}
        />
      </Dialog>

      {/* MODAL 3: Gestión de Categorías */}
      <Dialog
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        className="max-w-lg"
      >
        <DialogHeader
          title="Gestión de Categorías"
          description="Crea y gestiona las categorías de tus productos"
          onClose={() => setIsCategoryModalOpen(false)}
        />
        <CategoryManager
          isModal={true}
          showHeader={false}
          onClose={() => setIsCategoryModalOpen(false)}
        />
      </Dialog>
    </div>
  )
}
