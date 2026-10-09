"use client"

import React, { useEffect, useState } from "react"
import { QrCode, Eye } from "lucide-react"
import { toast } from "sonner"
import { useCatalog } from "@/app/dashboard/products/useCatalog"
import { Product } from "@/types"
import { Button } from "@/components/ui/button"
import { DailyMenuSection } from "./components/daily-menu-section"
import { MenuQrView } from "./components/menu-qr-view"
import { MenuPreview } from "./components/menu-preview"
import { EditProductDialog } from "./components/edit-product-dialog"
import { AddDailySpecialDialog } from "./components/add-daily-special-dialog"
import { getMenuSettingsApi, updateMenuSettingsApi } from "./api"
import { useAuth } from "@/app/auth/useAuth"

export default function MenuPage() {
  const { token } = useAuth()
  const {
    products,
    categoryEntities,
    setProducts,
    deleteProduct,
    toggleDailySpecial,
    setDailyShift,
    fetchCatalog,
    addProductAsync,
    toggleDailySpecialAsync,
    deleteProductAsync,
    updateProductAsync,
  } = useCatalog()

  const [dailyMenuPrice, setDailyMenuPrice] = useState<number>(15.0)
  const [viewMode, setViewMode] = useState<"admin" | "qr" | "preview">("admin")
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [isAddDailySpecialOpen, setIsAddDailySpecialOpen] = useState(false)
  const [dishTypeToAdd, setDishTypeToAdd] = useState<"ENTRADA" | "FONDO">("ENTRADA")

  useEffect(() => {
    if (token) {
      fetchCatalog(token)
      getMenuSettingsApi(token)
        .then((data) => {
          if (data && typeof data.dailyMenuPrice === "number") {
            setDailyMenuPrice(data.dailyMenuPrice)
          }
        })
        .catch((err) => console.error("Error cargando configuración del menú:", err))
    }
  }, [token, fetchCatalog])

  const handleUpdateMenuPrice = async (newPrice: number) => {
    if (token) {
      try {
        const res = await updateMenuSettingsApi(token, newPrice)
        setDailyMenuPrice(res.dailyMenuPrice)
        toast.success(`Precio general del menú actualizado a S/ ${res.dailyMenuPrice.toFixed(2)}`)
      } catch (error) {
        toast.error("Error al actualizar el precio general del menú")
      }
    } else {
      setDailyMenuPrice(newPrice)
      toast.success(`Precio general del menú actualizado a S/ ${newPrice.toFixed(2)}`)
    }
  }

  const handleOpenAddModal = (dishType: "ENTRADA" | "FONDO") => {
    setDishTypeToAdd(dishType)
    setIsAddDailySpecialOpen(true)
  }

  const handleAddDailySpecial = async (payload: {
    name: string
    price: number
    categoryId: number
    dailyShift: "almuerzo" | "cena" | "ambos"
    dishType: "ENTRADA" | "FONDO"
  }) => {
    if (token) {
      const ok = await addProductAsync(
        token,
        payload.name,
        payload.price,
        payload.categoryId,
        undefined,
        true,
        payload.dailyShift,
        payload.dishType
      )
      if (ok) {
        const tipoStr = payload.dishType === "ENTRADA" ? "Entrada" : "Plato de Fondo"
        toast.success(`"${payload.name}" registrado como ${tipoStr} del Día`)
        await fetchCatalog(token)
      } else {
        toast.error("Error al agregar el plato del día")
      }
    }
  }

  const handleToggleDailySpecial = async (prod: Product) => {
    const isEntrada =
      prod.dishType === "ENTRADA" ||
      (typeof prod.category === "string" && prod.category.toLowerCase().includes("entrada"))

    if (isEntrada) {
      const nextSpecial = !prod.isDailySpecial
      const nextExtra = false
      const toastMsg = nextSpecial
        ? `"${prod.name}" habilitada en las Entradas del Menú ⭐`
        : `"${prod.name}" deshabilitada del Menú`

      if (token) {
        const ok = await toggleDailySpecialAsync(token, prod.id, nextSpecial, undefined, nextExtra)
        if (ok) {
          toast.success(toastMsg)
          await fetchCatalog(token)
        } else {
          toast.error("Error al actualizar la entrada en el menú")
        }
      } else {
        setProducts(
          products.map((p) =>
            p.id === prod.id
              ? { ...p, isDailySpecial: nextSpecial, isDailyExtra: false }
              : p
          )
        )
        toast.success(toastMsg)
      }
      return
    }

    let nextSpecial = false
    let nextExtra = false
    let toastMsg = ""

    if (!prod.isDailySpecial && !prod.isDailyExtra) {
      nextSpecial = true
      nextExtra = false
      toastMsg = `"${prod.name}" habilitado en el Menú del Día ⭐`
    } else if (prod.isDailySpecial) {
      nextSpecial = false
      nextExtra = true
      toastMsg = `"${prod.name}" configurado como Extra (🔶 S/ 15.00)`
    } else {
      nextSpecial = false
      nextExtra = false
      toastMsg = `"${prod.name}" deshabilitado de la carta y menú`
    }

    if (token) {
      const ok = await toggleDailySpecialAsync(token, prod.id, nextSpecial, undefined, nextExtra)
      if (ok) {
        toast.success(toastMsg)
        await fetchCatalog(token)
      } else {
        toast.error("Error al actualizar el plato en el menú")
      }
    } else {
      setProducts(
        products.map((p) =>
          p.id === prod.id
            ? { ...p, isDailySpecial: nextSpecial, isDailyExtra: nextExtra }
            : p
        )
      )
      toast.success(toastMsg)
    }
  }

  const handleSetDailyShift = async (id: string | number, shift: any) => {
    if (token) {
      const ok = await toggleDailySpecialAsync(token, id, true, shift)
      if (ok) {
        toast.success(`Turno actualizado a ${String(shift).toUpperCase()}`)
        await fetchCatalog(token)
      }
    } else {
      setDailyShift(id, shift)
    }
  }

  const handleSaveEditedProduct = async (updated: Product) => {
    if (token) {
      const catEntity = categoryEntities.find(
        (c) => c.name.toLowerCase() === (updated.category || "").toLowerCase()
      )
      const categoryId = updated.categoryId || catEntity?.id

      let shiftEnum: string | undefined = undefined
      if (updated.dailyShift === "almuerzo") shiftEnum = "LUNCH"
      else if (updated.dailyShift === "cena") shiftEnum = "DINNER"
      else if (updated.dailyShift === "ambos") shiftEnum = "BOTH"

      const ok = await updateProductAsync(token, updated.id, {
        name: updated.name,
        price: updated.price,
        categoryId,
        dishType: updated.dishType,
        dailyShift: shiftEnum,
        stock: updated.stock,
      })
      if (ok) {
        toast.success(`Plato "${updated.name}" actualizado`)
        await fetchCatalog(token)
      } else {
        toast.error("No se pudo actualizar el plato en el servidor")
      }
    } else {
      setProducts(products.map((p) => (String(p.id) === String(updated.id) ? updated : p)))
      toast.success(`Plato "${updated.name}" actualizado`)
    }
  }

  const handleDeleteProduct = async (id: string | number) => {
    const prod = products.find((p) => p.id === id)
    const nameStr = prod ? prod.name : "el plato"
    if (confirm(`¿Estás seguro de eliminar "${nameStr}"?`)) {
      if (token) {
        const ok = await deleteProductAsync(token, id)
        if (ok) {
          toast.success(`"${nameStr}" eliminado`)
          await fetchCatalog(token)
        }
      } else {
        deleteProduct(id)
        toast.success("Plato eliminado")
      }
    }
  }

  if (viewMode === "qr") {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto">
        <MenuQrView onBack={() => setViewMode("admin")} />
      </div>
    )
  }

  if (viewMode === "preview") {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto">
        <MenuPreview products={products} dailyMenuPrice={dailyMenuPrice} onBack={() => setViewMode("admin")} />
      </div>
    )
  }

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      {/* Add Daily Special Modal (Entrada o Fondo) */}
      <AddDailySpecialDialog
        isOpen={isAddDailySpecialOpen}
        onClose={() => setIsAddDailySpecialOpen(false)}
        initialDishType={dishTypeToAdd}
        categories={categoryEntities}
        onAdd={handleAddDailySpecial}
      />

      {/* Edit Product Modal */}
      <EditProductDialog
        product={editingProduct}
        isOpen={!!editingProduct}
        onClose={() => setEditingProduct(null)}
        onSave={handleSaveEditedProduct}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Gestión de la Carta y Menú Digital
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Configura los platos del día (Entradas y Fondos) y el precio general del Menú.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setViewMode("qr")}
            className="gap-2 cursor-pointer border-[#E5DFD3]"
          >
            <QrCode className="w-4 h-4 text-[#F39200]" /> Ver QR
          </Button>
          <Button
            size="sm"
            onClick={() => window.open("/carta", "_blank")}
            className="bg-[#F39200] hover:bg-[#D97706] text-white font-bold gap-2 cursor-pointer"
          >
            <Eye className="w-4 h-4" /> Ver Carta (PDF)
          </Button>
        </div>
      </div>

      {/* Section: Menú del Día (Entradas y Platos de Fondo con Precio General y Búsqueda) - Deshabilitado y oculto temporalmente */}
      {/*
      <DailyMenuSection
        products={products}
        dailyMenuPrice={dailyMenuPrice}
        onUpdateMenuPrice={handleUpdateMenuPrice}
        onSetDailyShift={handleSetDailyShift}
        onToggleDailySpecial={handleToggleDailySpecial}
        onEditProduct={setEditingProduct}
        onDeleteProduct={handleDeleteProduct}
        onOpenAddModal={handleOpenAddModal}
      />
      */}
    </div>
  )
}
