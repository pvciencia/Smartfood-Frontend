import { create } from "zustand"
import { Supply, SupplyCategory } from "./type"
import {
  BODEGA_CATEGORIAS,
  INSUMO_UNITS,
  SEED_INSUMOS,
} from "@/config/constants"
import {
  getSupplyCategoriesApi,
  createSupplyCategoryApi,
  deleteSupplyCategoryApi,
  getSuppliesApi,
  createSupplyApi,
  updateSupplyStockApi,
  restockSupplyApi,
  deleteSupplyApi,
} from "./api"

interface StoreState {
  supplies: Supply[]
  categories: string[]
  categoryEntities: SupplyCategory[]
  units: string[]
  isLoading: boolean

  // Local Actions
  addCategory: (name: string) => boolean
  deleteCategory: (name: string) => boolean
  addSupply: (name: string, unit: string, category: string, stock: number) => void
  updateStock: (id: string | number, delta: number) => void
  restockSupply: (id: string | number, amount: number) => void
  deleteSupply: (id: string | number) => void

  // Async API Integration Actions
  fetchStore: (token: string) => Promise<void>
  addCategoryAsync: (token: string, name: string) => Promise<boolean>
  deleteCategoryAsync: (token: string, id: number) => Promise<boolean>
  addSupplyAsync: (
    token: string,
    name: string,
    unit: string,
    categoryId: number,
    stock: number
  ) => Promise<boolean>
  updateStockAsync: (
    token: string,
    id: string | number,
    delta: number
  ) => Promise<boolean>
  restockSupplyAsync: (
    token: string,
    id: string | number,
    amount: number
  ) => Promise<boolean>
  deleteSupplyAsync: (token: string, id: string | number) => Promise<boolean>
}

const uid = () => Math.random().toString(36).slice(2, 9)

export const useStore = create<StoreState>((set, get) => ({
  supplies: SEED_INSUMOS as Supply[],
  categories: BODEGA_CATEGORIAS,
  categoryEntities: [],
  units: INSUMO_UNITS,
  isLoading: false,

  addCategory: (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return false
    const { categories } = get()
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      return false
    }
    set({ categories: [...categories, trimmed] })
    return true
  },

  deleteCategory: (name: string) => {
    set((state) => ({
      categories: state.categories.filter((c) => c !== name),
      supplies: state.supplies.filter((s) => s.category !== name),
    }))
    return true
  },

  addSupply: (name: string, unit: string, category: string, stock: number) => {
    const trimmed = name.trim()
    if (!trimmed) return
    const newSupply: Supply = {
      id: uid(),
      name: trimmed,
      unit,
      category,
      stock: Math.max(0, stock),
    }
    set((state) => ({ supplies: [...state.supplies, newSupply] }))
  },

  updateStock: (id: string | number, delta: number) => {
    set((state) => ({
      supplies: state.supplies.map((s) =>
        s.id === id
          ? { ...s, stock: Math.max(0, (s.stock ?? 0) + delta) }
          : s
      ),
    }))
  },

  restockSupply: (id: string | number, amount: number) => {
    if (amount <= 0) return
    set((state) => ({
      supplies: state.supplies.map((s) =>
        s.id === id ? { ...s, stock: (s.stock ?? 0) + amount } : s
      ),
    }))
  },

  deleteSupply: (id: string | number) => {
    set((state) => ({
      supplies: state.supplies.filter((s) => s.id !== id),
    }))
  },

  // Async API Integration
  fetchStore: async (token) => {
    if (!token) return
    set({ isLoading: true })
    try {
      const [categoriesData, suppliesData] = await Promise.all([
        getSupplyCategoriesApi(token),
        getSuppliesApi(token),
      ])

      const categoryNames = categoriesData.map((c) => c.name)

      set({
        categoryEntities: categoriesData,
        categories: categoryNames,
        supplies: suppliesData,
        isLoading: false,
      })
    } catch (error) {
      console.error("Error cargando bodega del backend:", error)
      set({ isLoading: false })
    }
  },

  addCategoryAsync: async (token, name) => {
    try {
      const newCat = await createSupplyCategoryApi(token, { name })
      set((state) => ({
        categoryEntities: [...state.categoryEntities, newCat],
        categories: [...state.categories, newCat.name],
      }))
      return true
    } catch (error) {
      console.error("Error creando categoría de bodega:", error)
      return false
    }
  },

  deleteCategoryAsync: async (token, id) => {
    try {
      await deleteSupplyCategoryApi(token, id)
      set((state) => {
        const cat = state.categoryEntities.find((c) => c.id === id)
        const name = cat?.name
        return {
          categoryEntities: state.categoryEntities.filter((c) => c.id !== id),
          categories: state.categories.filter((c) => c !== name),
          supplies: state.supplies.filter((s) => s.category !== name),
        }
      })
      return true
    } catch (error) {
      console.error("Error eliminando categoría de bodega:", error)
      return false
    }
  },

  addSupplyAsync: async (token, name, unit, categoryId, stock) => {
    try {
      const newSup = await createSupplyApi(token, { name, unit, categoryId, stock })
      set((state) => ({
        supplies: [...state.supplies, newSup],
      }))
      return true
    } catch (error) {
      console.error("Error creando insumo:", error)
      return false
    }
  },

  updateStockAsync: async (token, id, delta) => {
    try {
      const numId = typeof id === "number" ? id : parseInt(id, 10)
      const updatedSup = await updateSupplyStockApi(token, numId, { delta })
      set((state) => ({
        supplies: state.supplies.map((s) => (s.id === id ? updatedSup : s)),
      }))
      return true
    } catch (error) {
      console.error("Error actualizando stock:", error)
      return false
    }
  },

  restockSupplyAsync: async (token, id, amount) => {
    try {
      const numId = typeof id === "number" ? id : parseInt(id, 10)
      const updatedSup = await restockSupplyApi(token, numId, { amount })
      set((state) => ({
        supplies: state.supplies.map((s) => (s.id === id ? updatedSup : s)),
      }))
      return true
    } catch (error) {
      console.error("Error reabasteciendo insumo:", error)
      return false
    }
  },

  deleteSupplyAsync: async (token, id) => {
    try {
      const numId = typeof id === "number" ? id : parseInt(id, 10)
      if (!isNaN(numId)) {
        await deleteSupplyApi(token, numId)
      }
      set((state) => ({
        supplies: state.supplies.filter((s) => s.id !== id),
      }))
      return true
    } catch (error) {
      console.error("Error eliminando insumo:", error)
      return false
    }
  },
}))
