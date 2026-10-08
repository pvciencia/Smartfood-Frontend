import { create } from "zustand"
import { Product, DailyShift, ProductCategory, CreateComboPayload } from "./type"
import {
  getProductCategoriesApi,
  createProductCategoryApi,
  deleteProductCategoryApi,
  getProductsApi,
  createProductApi,
  createComboApi,
  updateProductApi,
  deleteProductApi,
  toggleDailySpecialApi,
  updateProductCategoryApi,
  patchProductStockApi,
  toggleSoldOutApi,
  toggleHiddenApi,
} from "./api"

export const DEFAULT_CATEGORIES: string[] = []
export const INITIAL_PRODUCTS: Product[] = []

interface CatalogState {
  categories: string[]
  categoryEntities: ProductCategory[]
  products: Product[]
  isLoading: boolean

  // Local Actions
  addCategory: (name: string) => boolean
  deleteCategory: (name: string) => boolean
  addProduct: (name: string, price: number, category: string) => void
  deleteProduct: (id: string | number) => void
  toggleDailySpecial: (id: string | number) => void
  setDailyShift: (id: string | number, shift: DailyShift) => void
  setProducts: (products: Product[]) => void

  // Async Backend Integration Actions
  fetchCatalog: (token: string) => Promise<void>
  addCategoryAsync: (token: string, name: string, isBodega?: boolean) => Promise<boolean>
  updateCategoryAsync: (token: string, id: number, name: string) => Promise<{ success: boolean; error?: string }>
  deleteCategoryAsync: (
    token: string,
    id: number,
    force?: boolean,
    reassignToCategoryId?: number
  ) => Promise<{ success: boolean; error?: string; message?: string }>
  addProductAsync: (
    token: string,
    name: string,
    price: number,
    categoryId: number,
    stock?: number,
    isDailySpecial?: boolean,
    dailyShift?: string,
    dishType?: "ENTRADA" | "FONDO"
  ) => Promise<boolean>
  deleteProductAsync: (token: string, id: number | string) => Promise<boolean>
  toggleDailySpecialAsync: (
    token: string,
    id: number | string,
    isDailySpecial: boolean,
    dailyShift?: string,
    isDailyExtra?: boolean
  ) => Promise<boolean>
  toggleSoldOutAsync: (token: string, id: number | string, isSoldOut: boolean) => Promise<boolean>
  toggleHiddenAsync: (token: string, id: number | string, isHidden: boolean) => Promise<boolean>
  toggleDishCategoryAsync: (token: string, categoryId: number) => Promise<boolean>
  toggleBodegaCategoryAsync: (token: string, categoryId: number) => Promise<boolean>
  updateStockAsync: (token: string, productId: number | string, stock: number) => Promise<boolean>
  updateProductAsync: (token: string, productId: number | string, payload: any) => Promise<boolean>
  createComboAsync: (token: string, payload: CreateComboPayload) => Promise<boolean>
}

const uid = () => Math.random().toString(36).slice(2, 9)

export const useCatalog = create<CatalogState>((set, get) => ({
  categories: DEFAULT_CATEGORIES,
  categoryEntities: [],
  products: INITIAL_PRODUCTS,
  isLoading: false,

  setProducts: (products: Product[]) => set({ products }),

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
    const { categories, products } = get()
    const isUsed = products.some((p) => p.category.toLowerCase() === name.toLowerCase())
    if (isUsed) return false
    set({ categories: categories.filter((c) => c !== name) })
    return true
  },

  addProduct: (name: string, price: number, category: string) => {
    const newProduct: Product = {
      id: uid(),
      name: name.trim(),
      price: Math.max(0, price),
      category: category || "Acompañamientos",
      isDailySpecial: false,
    }
    set((state) => ({ products: [...state.products, newProduct] }))
  },

  deleteProduct: (id: string | number) => {
    set((state) => ({
      products: state.products.filter((p) => String(p.id) !== String(id)),
    }))
  },

  toggleDailySpecial: (id: string | number) => {
    set((state) => ({
      products: state.products.map((p) => {
        if (String(p.id) !== String(id)) return p
        const nextState = !p.isDailySpecial
        return {
          ...p,
          isDailySpecial: nextState,
          dailyShift: nextState ? "ambos" : undefined,
        }
      }),
    }))
  },

  setDailyShift: (id: string | number, shift: DailyShift) => {
    set((state) => ({
      products: state.products.map((p) =>
        String(p.id) === String(id) ? { ...p, dailyShift: shift } : p
      ),
    }))
  },

  // Async API Integration
  fetchCatalog: async (token) => {
    if (!token) return
    set({ isLoading: true })
    try {
      const [categoriesData, productsData] = await Promise.all([
        getProductCategoriesApi(token),
        getProductsApi(token),
      ])

      const categoryNames = categoriesData
        .map((c) => (typeof c === "string" ? c : c?.name))
        .filter(Boolean) as string[]

      const mappedProducts: Product[] = productsData.map((p: any) => {
        let shiftStr = "ambos"
        if (p.dailyShift) {
          const s = String(p.dailyShift).toLowerCase()
          if (s === "lunch" || s === "almuerzo") shiftStr = "almuerzo"
          else if (s === "dinner" || s === "cena") shiftStr = "cena"
          else shiftStr = "ambos"
        }
        return {
          ...p,
          price: typeof p.price === "number" ? p.price : parseFloat(String(p.price)) || 0,
          category: typeof p.category === "string" ? p.category : p.category?.name || "General",
          dailyShift: shiftStr as any,
          isSoldOut: Boolean(p.isSoldOut),
          isHidden: Boolean(p.isHidden),
        }
      })

      set({
        categoryEntities: categoriesData,
        categories: categoryNames,
        products: mappedProducts,
        isLoading: false,
      })
    } catch (error) {
      console.error("Error cargando productos del backend:", error)
      set({ isLoading: false })
    }
  },

  addCategoryAsync: async (token, name, isBodega = false) => {
    try {
      const newCat = await createProductCategoryApi(token, { name, isBodega })
      const catName = typeof newCat === "string" ? newCat : newCat?.name
      set((state) => {
        const exists = state.categoryEntities.some((c) => c.id === newCat.id)
        return {
          categoryEntities: exists
            ? state.categoryEntities.map((c) => (c.id === newCat.id ? newCat : c))
            : [...state.categoryEntities, newCat],
          categories:
            catName && !state.categories.includes(catName)
              ? [...state.categories, catName]
              : state.categories,
        }
      })
      return true
    } catch (error) {
      console.error("Error creando categoría de producto:", error)
      return false
    }
  },

  updateCategoryAsync: async (token, id, name) => {
    try {
      const trimmed = name.trim()
      if (!trimmed) return { success: false, error: "El nombre no puede estar vacío" }

      const updated = await updateProductCategoryApi(token, id, { name: trimmed })
      const oldCat = get().categoryEntities.find((c) => c.id === id)
      const oldName = oldCat?.name || ""

      set((state) => ({
        categoryEntities: state.categoryEntities.map((c) => (c.id === id ? { ...c, name: trimmed } : c)),
        categories: state.categories.map((c) => (c === oldName ? trimmed : c)),
        products: state.products.map((p) =>
          p.categoryId === id || p.category === oldName ? { ...p, category: trimmed } : p
        ),
      }))

      return { success: true }
    } catch (error: any) {
      console.error("Error actualizando categoría:", error)
      return { success: false, error: error?.message || "Error al actualizar categoría" }
    }
  },

  deleteCategoryAsync: async (token, id, force = false, reassignToCategoryId?: number) => {
    try {
      const res = await deleteProductCategoryApi(token, id, force, reassignToCategoryId)
      const targetCat = reassignToCategoryId ? get().categoryEntities.find((c) => c.id === reassignToCategoryId) : null

      set((state) => {
        const deletedCat = state.categoryEntities.find((c) => c.id === id)
        const name = deletedCat?.name

        let nextProducts = state.products
        if (reassignToCategoryId && targetCat) {
          nextProducts = state.products.map((p) =>
            p.categoryId === id || p.category === name
              ? { ...p, categoryId: reassignToCategoryId, category: targetCat.name }
              : p
          )
        } else if (force) {
          nextProducts = state.products.filter((p) => p.categoryId !== id && p.category !== name)
        }

        return {
          categoryEntities: state.categoryEntities.filter((c) => c.id !== id),
          categories: state.categories.filter((c) => c !== name),
          products: nextProducts,
        }
      })
      return { success: true, message: res?.message }
    } catch (error: any) {
      console.error("Error eliminando categoría:", error)
      return { success: false, error: error?.message || "Error al eliminar categoría del servidor" }
    }
  },

  toggleDishCategoryAsync: async (token, categoryId) => {
    try {
      const currentCat = get().categoryEntities.find((c) => c.id === categoryId)
      if (!currentCat) return false
      const nextState = !currentCat.isDishCategory

      const updated = await updateProductCategoryApi(token, categoryId, { isDishCategory: nextState })
      set((state) => ({
        categoryEntities: state.categoryEntities.map((c) => (c.id === categoryId ? updated : c)),
        products: state.products.map((p) =>
          p.categoryId === categoryId ? { ...p, isDishCategory: nextState } : p
        ),
      }))
      return true
    } catch (error) {
      console.error("Error alternando categoría de platos del día:", error)
      return false
    }
  },

  addProductAsync: async (token, name, price, categoryId, stock, isDailySpecial, dailyShift, dishType) => {
    try {
      let shiftEnum: string | undefined = undefined
      if (dailyShift === "almuerzo") shiftEnum = "LUNCH"
      if (dailyShift === "cena") shiftEnum = "DINNER"
      if (dailyShift === "ambos") shiftEnum = "BOTH"

      const newProd = await createProductApi(token, {
        name,
        price,
        categoryId,
        stock,
        isDailySpecial,
        dailyShift: shiftEnum,
        dishType,
      })
      set((state) => ({
        products: [...state.products, newProd],
      }))
      return true
    } catch (error) {
      console.error("Error creando producto:", error)
      return false
    }
  },

  deleteProductAsync: async (token, id) => {
    try {
      const numId = typeof id === "number" ? id : parseInt(id, 10)
      if (!isNaN(numId)) {
        await deleteProductApi(token, numId)
      }
      set((state) => ({
        products: state.products.filter((p) => String(p.id) !== String(id)),
      }))
      return true
    } catch (error) {
      console.error("Error eliminando producto:", error)
      return false
    }
  },

  toggleDailySpecialAsync: async (token, id, isDailySpecial, dailyShift, isDailyExtra) => {
    try {
      const numId = typeof id === "number" ? id : parseInt(String(id), 10)
      let shiftEnum: string | undefined = undefined
      if (dailyShift === "almuerzo") shiftEnum = "LUNCH"
      if (dailyShift === "cena") shiftEnum = "DINNER"
      if (dailyShift === "ambos") shiftEnum = "BOTH"

      const updatedProd = await toggleDailySpecialApi(token, numId, isDailySpecial, shiftEnum, isDailyExtra)
      let shiftStr = "ambos"
      if (updatedProd.dailyShift) {
        const s = String(updatedProd.dailyShift).toLowerCase()
        if (s === "lunch" || s === "almuerzo") shiftStr = "almuerzo"
        else if (s === "dinner" || s === "cena") shiftStr = "cena"
        else shiftStr = "ambos"
      }

      const sanitizedProd: Product = {
        ...updatedProd,
        price: typeof updatedProd.price === "number" ? updatedProd.price : parseFloat(String(updatedProd.price)) || 0,
        category: typeof updatedProd.category === "string" ? updatedProd.category : (updatedProd.category as any)?.name || "General",
        dailyShift: shiftStr as any,
        isDailyExtra: Boolean(updatedProd.isDailyExtra),
        isSoldOut: Boolean(updatedProd.isSoldOut),
        isHidden: Boolean(updatedProd.isHidden),
      }

      set((state) => ({
        products: state.products.map((p) => (String(p.id) === String(id) ? sanitizedProd : p)),
      }))
      return true
    } catch (error) {
      console.error("Error alternando plato del día:", error)
      return false
    }
  },

  toggleSoldOutAsync: async (token, id, isSoldOut) => {
    try {
      const numId = typeof id === "number" ? id : parseInt(String(id), 10)
      const updatedProd = await toggleSoldOutApi(token, numId, isSoldOut)
      set((state) => ({
        products: state.products.map((p) =>
          String(p.id) === String(id) ? { ...p, isSoldOut: updatedProd.isSoldOut } : p
        ),
      }))
      return true
    } catch (error) {
      console.error("Error alternando estado de agotado:", error)
      return false
    }
  },

  toggleHiddenAsync: async (token, id, isHidden) => {
    try {
      const numId = typeof id === "number" ? id : parseInt(String(id), 10)
      const updatedProd = await toggleHiddenApi(token, numId, isHidden)
      set((state) => ({
        products: state.products.map((p) =>
          String(p.id) === String(id) ? { ...p, isHidden: updatedProd.isHidden } : p
        ),
      }))
      return true
    } catch (error) {
      console.error("Error alternando visibilidad:", error)
      return false
    }
  },

  toggleBodegaCategoryAsync: async (token, categoryId) => {
    try {
      const current = get().categoryEntities.find((c) => c.id === categoryId)
      if (!current) return false
      const nextState = !current.isBodega

      const updated = await updateProductCategoryApi(token, categoryId, {
        isBodega: nextState,
      })

      set((state) => ({
        categoryEntities: state.categoryEntities.map((c) =>
          c.id === categoryId ? { ...c, isBodega: updated.isBodega } : c
        ),
      }))
      return true
    } catch (error) {
      console.error("Error alternando categoría de bodega:", error)
      return false
    }
  },

  updateStockAsync: async (token, productId, stock) => {
    try {
      const numId = typeof productId === "number" ? productId : parseInt(productId, 10)
      const updatedProd = await patchProductStockApi(token, numId, stock)
      set((state) => ({
        products: state.products.map((p) =>
          String(p.id) === String(productId) ? { ...p, stock: updatedProd.stock } : p
        ),
      }))
      return true
    } catch (error) {
      console.error("Error actualizando stock de producto:", error)
      return false
    }
  },

  updateProductAsync: async (token, productId, payload) => {
    try {
      const numId = typeof productId === "number" ? productId : parseInt(String(productId), 10)
      const updatedProd = await updateProductApi(token, numId, payload)

      let shiftStr = "ambos"
      if (updatedProd.dailyShift) {
        const s = String(updatedProd.dailyShift).toLowerCase()
        if (s === "lunch" || s === "almuerzo") shiftStr = "almuerzo"
        else if (s === "dinner" || s === "cena") shiftStr = "cena"
        else shiftStr = "ambos"
      }

      const sanitizedProd: Product = {
        ...updatedProd,
        price: typeof updatedProd.price === "number" ? updatedProd.price : parseFloat(String(updatedProd.price)) || 0,
        category: typeof updatedProd.category === "string" ? updatedProd.category : (updatedProd.category as any)?.name || "General",
        dailyShift: shiftStr as any,
        isSoldOut: Boolean(updatedProd.isSoldOut),
        isHidden: Boolean(updatedProd.isHidden),
      }

      set((state) => ({
        products: state.products.map((p) => (String(p.id) === String(productId) ? { ...p, ...sanitizedProd } : p)),
      }))
      return true
    } catch (error) {
      console.error("Error actualizando producto:", error)
      return false
    }
  },

  createComboAsync: async (token, payload) => {
    try {
      await createComboApi(token, payload)
      // Refrescamos el catálogo completo para obtener los nuevos productos/combos creados
      await get().fetchCatalog(token)
      return true
    } catch (error: any) {
      console.error("Error creando combo:", error)
      throw error
    }
  },
}))
