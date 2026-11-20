import { create } from "zustand"
import {
  Table,
  Floor,
  TableOrder,
  ClosedComanda,
  TableStatus,
  TableSubview,
  OrderLine,
  PaymentInfo,
  Product,
} from "@/types/table"
import { SEED_FLOORS, SEED_TABLES } from "@/config/constants"
import { calculateRoundPricing } from "./utils/menu-pricing"
import { getMenuSettingsApi } from "@/app/dashboard/menu/api"
import {
  getFloorsApi,
  createFloorApi,
  deleteFloorApi,
  getTablesApi,
  createTableApi,
  deleteTableApi,
  openTableApi,
  updateTableCustomerApi,
  addRoundApi,
  closeTableApi,
  combineTablesApi,
  uncombineTableApi,
  getTableHistoryApi,
} from "./api"

interface TablesState {
  floors: Floor[]
  tables: Table[]
  selectedFloorId: number
  activeTableId: number | null
  orders: Record<number, TableOrder>
  closedComandas: ClosedComanda[]
  subview: TableSubview
  isLoading: boolean

  // Actions
  setSelectedFloorId: (floorId: number) => void
  setActiveTableId: (tableId: number | null) => void
  setSubview: (subview: TableSubview) => void
  openTable: (
    tableId: number,
    waiter: string,
    customer?: { dni: string; name: string; phone?: string; email?: string }
  ) => void
  updateTableStatus: (tableId: number, status: TableStatus) => void
  addDraftLine: (
    tableId: number,
    product: Product,
    qty?: number,
    notes?: string
  ) => void
  addMenuDraftLine: (
    tableId: number,
    entry: Product,
    fondo: Product,
    qty: number,
    price: number,
    notes?: string
  ) => void
  updateDraftQty: (tableId: number, lineId: string, delta: number) => void
  removeDraftLine: (tableId: number, lineId: string) => void
  confirmRound: (tableId: number, customDailyMenuPrice?: number) => void
  closeTableOrder: (tableId: number, payment: PaymentInfo) => void
  addTable: (label: string, floorId: number) => void
  deleteTable: (id: number) => void
  addFloor: (name: string) => void

  // Async API Integration Actions
  fetchData: (token: string) => Promise<void>
  addFloorAsync: (token: string, name: string) => Promise<boolean>
  addTableAsync: (token: string, label: string, floorId: number) => Promise<boolean>
  deleteTableAsync: (token: string, id: number) => Promise<{ success: boolean; error?: string }>
  openTableAsync: (
    token: string,
    tableId: number,
    customer?: { dni: string; name: string; phone?: string; email?: string }
  ) => Promise<boolean>
  updateTableCustomerAsync: (
    token: string,
    tableId: number,
    customer: { dni: string; name: string; phone?: string; email?: string }
  ) => Promise<boolean>
  confirmRoundAsync: (token: string, tableId: number, customDailyMenuPrice?: number) => Promise<boolean>
  closeTableOrderAsync: (
    token: string,
    tableId: number,
    method: string,
    reference?: string,
    securityCode?: string,
    operationDate?: string,
    amount?: number,
    lines?: OrderLine[],
    receivedAmount?: number,
    changeAmount?: number,
    payments?: any[]
  ) => Promise<boolean>
  combineTablesAsync: (token: string, mainTableId: number, joinedTableId: number) => Promise<boolean>
  uncombineTableAsync: (token: string, tableId: number) => Promise<boolean>
  fetchTableHistory: (token: string, tableId: number, period?: string) => Promise<any[]>
  clearClosedComandas: () => void
}

const uid = () => Math.random().toString(36).slice(2, 9)

export const useTables = create<TablesState>((set, get) => ({
  floors: SEED_FLOORS,
  tables: SEED_TABLES,
  selectedFloorId: 0,
  activeTableId: null,
  orders: {},
  closedComandas: [],
  subview: "grid",
  isLoading: false,

  clearClosedComandas: () => set({ closedComandas: [] }),

  setSelectedFloorId: (floorId) => set({ selectedFloorId: floorId }),

  setActiveTableId: (tableId) => set({ activeTableId: tableId }),

  setSubview: (subview) => set({ subview }),

  openTable: (tableId, waiter, customer) => {
    set((state) => {
      const customerObj = customer
        ? {
            dni: customer.dni,
            name: customer.name,
            phone: customer.phone,
            email: customer.email,
          }
        : undefined

      const updatedTables = state.tables.map((t) =>
        t.id === tableId
          ? {
              ...t,
              status: "ocupada" as TableStatus,
              waiter,
              customer: customerObj || t.customer,
              customerName: customer?.name || t.customerName,
              customerDni: customer?.dni || t.customerDni,
            }
          : t
      )
      const existingOrder = state.orders[tableId]
      const newOrders = {
        ...state.orders,
        [tableId]: existingOrder
          ? {
              ...existingOrder,
              customer: customerObj || existingOrder.customer,
              customerName: customer?.name || existingOrder.customerName,
              customerDni: customer?.dni || existingOrder.customerDni,
            }
          : {
              tableId,
              waiter,
              customer: customerObj,
              customerName: customer?.name,
              customerDni: customer?.dni,
              rounds: [],
              draftLines: [],
              openedAt: new Date(),
            },
      }
      return {
        tables: updatedTables,
        orders: newOrders,
        activeTableId: tableId,
      }
    })
  },

  updateTableStatus: (tableId, status) => {
    set((state) => ({
      tables: state.tables.map((t) =>
        t.id === tableId ? { ...t, status } : t
      ),
    }))
  },

  addDraftLine: (tableId, product, qty = 1, notes = "") => {
    set((state) => {
      const currentOrder = state.orders[tableId] || {
        tableId,
        waiter: "Garzón",
        rounds: [],
        draftLines: [],
        openedAt: new Date(),
      }

      const prodId = typeof product.id === "number" ? product.id : parseInt(String(product.id), 10) || product.id
      const catName = typeof product.category === "string" ? product.category : (product.category as any)?.name || ""

      const existingIndex = currentOrder.draftLines.findIndex(
        (l) => String(l.productId) === String(prodId) && l.notes === notes
      )
      let updatedDrafts: OrderLine[]

      if (existingIndex >= 0) {
        updatedDrafts = currentOrder.draftLines.map((l, idx) =>
          idx === existingIndex ? { ...l, qty: l.qty + qty } : l
        )
      } else {
        const newLine: OrderLine = {
          id: uid(),
          productId: prodId,
          name: product.name,
          price: Number(product.price) || 0,
          regularPrice: Number(product.price) || 0,
          qty,
          notes,
          category: catName,
          dishType: product.dishType,
          isDishCategory: product.isDishCategory,
          isCombo: product.isCombo,
          isDailyExtra: product.isDailyExtra,
          isDailySpecial: product.isDailySpecial,
        }
        updatedDrafts = [...currentOrder.draftLines, newLine]
      }

      const updatedTables = state.tables.map((t) =>
        t.id === tableId && t.status === ("libre" as TableStatus)
          ? { ...t, status: "ocupada" as TableStatus }
          : t
      )

      return {
        tables: updatedTables,
        orders: {
          ...state.orders,
          [tableId]: { ...currentOrder, draftLines: updatedDrafts },
        },
      }
    })
  },

  addMenuDraftLine: (tableId, entry, fondo, qty = 1, price, notes = "") => {
    set((state) => {
      const currentOrder = state.orders[tableId] || {
        tableId,
        waiter: "Garzón",
        rounds: [],
        draftLines: [],
        openedAt: new Date(),
      }

      const prodId = typeof fondo.id === "number" ? fondo.id : parseInt(String(fondo.id), 10) || 1

      const existingIndex = currentOrder.draftLines.findIndex(
        (l) =>
          l.isMenu &&
          l.dishEntry === entry.name &&
          l.dishMain === fondo.name &&
          l.notes === notes
      )
      let updatedDrafts: OrderLine[]

      if (existingIndex >= 0) {
        updatedDrafts = currentOrder.draftLines.map((l, idx) =>
          idx === existingIndex ? { ...l, qty: l.qty + qty } : l
        )
      } else {
        const newLine: OrderLine = {
          id: uid(),
          productId: prodId,
          name: `Menú`,
          price,
          qty,
          dishEntry: entry.name,
          dishMain: fondo.name,
          isMenu: true,
          notes,
        }
        updatedDrafts = [...currentOrder.draftLines, newLine]
      }

      const updatedTables = state.tables.map((t) =>
        t.id === tableId && t.status === ("libre" as TableStatus)
          ? { ...t, status: "ocupada" as TableStatus }
          : t
      )

      return {
        tables: updatedTables,
        orders: {
          ...state.orders,
          [tableId]: { ...currentOrder, draftLines: updatedDrafts },
        },
      }
    })
  },

  updateDraftQty: (tableId, lineId, delta) => {
    set((state) => {
      const currentOrder = state.orders[tableId]
      if (!currentOrder) return state

      const updatedDrafts = currentOrder.draftLines
        .map((l) => (l.id === lineId ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0)

      return {
        orders: {
          ...state.orders,
          [tableId]: { ...currentOrder, draftLines: updatedDrafts },
        },
      }
    })
  },

  removeDraftLine: (tableId, lineId) => {
    set((state) => {
      const currentOrder = state.orders[tableId]
      if (!currentOrder) return state

      return {
        orders: {
          ...state.orders,
          [tableId]: {
            ...currentOrder,
            draftLines: currentOrder.draftLines.filter((l) => l.id !== lineId),
          },
        },
      }
    })
  },

  confirmRound: (tableId, customDailyMenuPrice = 10.0) => {
    set((state) => {
      const currentOrder = state.orders[tableId]
      if (!currentOrder || currentOrder.draftLines.length === 0) return state

      const pricingResult = calculateRoundPricing(
        currentOrder.draftLines,
        [],
        customDailyMenuPrice
      )

      const roundLines: OrderLine[] = pricingResult.lines.map((l) => ({
        id: l.id,
        productId: l.productId,
        name: l.name,
        price: l.price,
        qty: l.qty,
        notes: l.notes,
        category: l.category,
        dishType: l.dishType,
        isDishCategory: l.isDishCategory,
        isCombo: l.isCombo,
        isDailyExtra: l.isDailyExtra,
        isDailySpecial: l.isDailySpecial,
      }))

      const newRound = {
        id: uid(),
        lines: roundLines,
        comandaNum: currentOrder.rounds.length + 1,
        sentAt: new Date(),
      }

      const updatedTables = state.tables.map((t) =>
        t.id === tableId ? { ...t, status: "en_cocina" as TableStatus } : t
      )

      return {
        tables: updatedTables,
        orders: {
          ...state.orders,
          [tableId]: {
            ...currentOrder,
            rounds: [...currentOrder.rounds, newRound],
            draftLines: [],
          },
        },
      }
    })
  },

  closeTableOrder: (tableId, payment) => {
    set((state) => {
      const table = state.tables.find((t) => t.id === tableId)
      const floor = state.floors.find((f) => f.id === table?.floorId)
      const order = state.orders[tableId]

      if (!table || !order) return state

      const allLines = order.rounds.flatMap((r) => r.lines)
      const total = allLines.reduce((acc, l) => acc + l.price * l.qty, 0)

      const closedComanda: ClosedComanda = {
        id: uid(),
        tableId,
        tableLabel: table.label,
        floorName: floor?.name || "Piso 1",
        waiter: order.waiter,
        customer: order.customer || table.customer,
        customerName: order.customerName || table.customerName,
        customerDni: order.customerDni || table.customerDni,
        lines: allLines,
        total,
        closedAt: new Date(),
        payment,
      }

      const updatedTables = state.tables.map((t) =>
        t.id === tableId
          ? {
              ...t,
              status: "libre" as TableStatus,
              waiter: undefined,
              customer: undefined,
              customerName: undefined,
              customerDni: undefined,
            }
          : t
      )

      const newOrders = { ...state.orders }
      delete newOrders[tableId]

      return {
        tables: updatedTables,
        orders: newOrders,
        closedComandas: [closedComanda, ...state.closedComandas],
        activeTableId: null,
        subview: "grid",
      }
    })
  },

  addTable: (label, floorId) => {
    set((state) => {
      const nextId =
        state.tables.length > 0
          ? Math.max(...state.tables.map((t) => t.id)) + 1
          : 1
      const newTable: Table = {
        id: nextId,
        label,
        floorId,
        status: "libre",
      }
      return { tables: [...state.tables, newTable] }
    })
  },

  deleteTable: (id) => {
    set((state) => ({
      tables: state.tables.filter((t) => t.id !== id),
    }))
  },

  deleteTableAsync: async (token, id) => {
    try {
      await deleteTableApi(token, id)
      set((state) => ({
        tables: state.tables.filter((t) => t.id !== id),
      }))
      return { success: true }
    } catch (error: any) {
      console.error("Error eliminando mesa:", error)
      return { success: false, error: error.message || "No se pudo eliminar la mesa" }
    }
  },

  addFloor: (name) => {
    set((state) => {
      const nextId =
        state.floors.length > 0
          ? Math.max(...state.floors.map((f) => f.id)) + 1
          : 1
      const newFloor: Floor = {
        id: nextId,
        name,
      }
      return {
        floors: [...state.floors, newFloor],
        selectedFloorId: nextId,
      }
    })
  },

  // Async API Integration
  fetchData: async (token) => {
    if (!token) return
    set({ isLoading: true })
    try {
      const [floorsData, tablesData] = await Promise.all([
        getFloorsApi(token),
        getTablesApi(token),
      ])

      const { selectedFloorId } = get()
      const defaultFloorId =
        selectedFloorId && floorsData.some((f) => f.id === selectedFloorId)
          ? selectedFloorId
          : floorsData[0]?.id || 0

      // Extract active orders from backend tables response while preserving local draftLines
      const existingOrders = get().orders
      const mergedOrders: Record<number, TableOrder> = { ...existingOrders }

      tablesData.forEach((t) => {
        if (t.activeOrder) {
          const currentDrafts = existingOrders[t.id]?.draftLines || []
          mergedOrders[t.id] = {
            tableId: t.id,
            waiter: t.waiter || "Garzón",
            customer: t.customer || t.activeOrder.customer,
            customerName: t.customerName || t.activeOrder.customerName || t.customer?.name,
            customerDni: t.customerDni || t.activeOrder.customerDni || t.customer?.dni,
            openedAt: t.activeOrder.openedAt,
            totalAmount: t.activeOrder.totalAmount || 0,
            rounds: t.activeOrder.rounds.map((r) => ({
              id: String(r.id),
              comandaNum: r.comandaNum,
              sentAt: r.sentAt,
              lines: r.lines.map((l) => {
                let dishEntry: string | undefined = undefined
                let dishMain: string | undefined = undefined
                let isMenu = false
                let cleanNotes = l.notes || ""

                if (l.notes && l.notes.includes("[Menú] Entrada:")) {
                  isMenu = true
                  const match = l.notes.match(/\[Menú\] Entrada:\s*([^|]+)\s*\|\s*Fondo:\s*([^·\n]+)(?:\s*·\s*(.*))?/)
                  if (match) {
                    dishEntry = match[1].trim()
                    dishMain = match[2].trim()
                    cleanNotes = match[3]?.trim() || ""
                  }
                } else if (l.name.toLowerCase().startsWith("menú")) {
                  isMenu = true
                }

                return {
                  id: String(l.id),
                  productId: l.productId,
                  name: l.name,
                  price: l.price,
                  qty: l.qty,
                  dishEntry,
                  dishMain,
                  isMenu,
                  notes: cleanNotes,
                }
              }),
            })),
            draftLines: currentDrafts,
          }
        }
      })

      set({
        floors: floorsData,
        tables: tablesData,
        selectedFloorId: defaultFloorId,
        orders: mergedOrders,
        isLoading: false,
      })
    } catch (error) {
      console.error("Error cargando mesas del backend:", error)
      set({ isLoading: false })
    }
  },

  addFloorAsync: async (token, name) => {
    try {
      const newFloor = await createFloorApi(token, { name })
      set((state) => ({
        floors: [...state.floors, newFloor],
        selectedFloorId: newFloor.id,
      }))
      return true
    } catch (error) {
      console.error("Error creando piso:", error)
      return false
    }
  },

  addTableAsync: async (token, label, floorId) => {
    try {
      const newTable = await createTableApi(token, { label, floorId })
      set((state) => ({
        tables: [...state.tables, newTable],
      }))
      return true
    } catch (error) {
      console.error("Error creando mesa:", error)
      return false
    }
  },

  openTableAsync: async (token, tableId, customer) => {
    try {
      const payload = customer
        ? {
            customerDni: customer.dni,
            customerName: customer.name,
            customerPhone: customer.phone,
            customerEmail: customer.email,
          }
        : undefined

      const updatedTable = await openTableApi(token, tableId, payload)
      set((state) => ({
        tables: state.tables.map((t) => (t.id === tableId ? updatedTable : t)),
        activeTableId: tableId,
      }))
      return true
    } catch (error) {
      console.error("Error abriendo mesa:", error)
      return false
    }
  },

  updateTableCustomerAsync: async (token, tableId, customer) => {
    try {
      const payload = {
        customerDni: customer.dni,
        customerName: customer.name,
        customerPhone: customer.phone,
        customerEmail: customer.email,
      }
      const updatedTable = await updateTableCustomerApi(token, tableId, payload)
      set((state) => ({
        tables: state.tables.map((t) => (t.id === tableId ? updatedTable : t)),
      }))
      return true
    } catch (error) {
      console.error("Error actualizando cliente de la mesa:", error)
      return false
    }
  },

  confirmRoundAsync: async (token, tableId, customDailyMenuPrice) => {
    const { orders } = get()
    const currentOrder = orders[tableId]
    if (!currentOrder || currentOrder.draftLines.length === 0) return false

    let menuPrice = customDailyMenuPrice
    if (typeof menuPrice !== "number") {
      try {
        const settings = await getMenuSettingsApi(token)
        if (settings && typeof settings.dailyMenuPrice === "number") {
          menuPrice = settings.dailyMenuPrice
        }
      } catch (err) {
        console.warn("Could not fetch dailyMenuPrice in confirmRoundAsync:", err)
      }
    }
    if (typeof menuPrice !== "number") {
      menuPrice = 10.0
    }

    // Aplicar lógica de emparejamiento 1 a 1 de Menú del Día con el precio dinámico configurado
    const pricingResult = calculateRoundPricing(
      currentOrder.draftLines,
      [],
      menuPrice
    )

    const linesPayload = pricingResult.lines.map((l) => {
      let combinedNotes = l.notes || ""
      if (l.isMenuPair && l.isEntry) {
        const menuSpec = `[Entrada de Menú]`
        combinedNotes = combinedNotes ? `${menuSpec} · ${combinedNotes}` : menuSpec
      } else if (l.isMenuPair && l.isFondo) {
        const menuSpec = `[Plato Principal de Menú]`
        combinedNotes = combinedNotes ? `${menuSpec} · ${combinedNotes}` : menuSpec
      }

      return {
        productId: typeof l.productId === "number" ? l.productId : parseInt(String(l.productId), 10) || 1,
        productName: l.name,
        quantity: l.qty,
        price: Number(l.price.toFixed(2)),
        notes: combinedNotes || undefined,
      }
    })

    try {
      const updatedTable = await addRoundApi(token, tableId, { lines: linesPayload })
      const backendOrder = updatedTable?.activeOrder
      const updatedRounds = backendOrder?.rounds?.length
        ? backendOrder.rounds
        : [
            ...(currentOrder.rounds || []),
            {
              id: uid(),
              lines: [...currentOrder.draftLines],
              comandaNum: 1000 + (currentOrder.rounds?.length || 0) + 1,
              sentAt: new Date(),
            },
          ]

      set((state) => ({
        tables: state.tables.map((t) => (t.id === tableId ? updatedTable : t)),
        orders: {
          ...state.orders,
          [tableId]: {
            ...currentOrder,
            tableId,
            waiter: backendOrder?.waiter || currentOrder.waiter || "Garzón",
            rounds: updatedRounds,
            draftLines: [],
            openedAt: backendOrder?.openedAt || currentOrder.openedAt || new Date(),
          },
        },
      }))
      return true
    } catch (error) {
      console.error("Error enviando ronda:", error)
      return false
    }
  },

  closeTableOrderAsync: async (
    token,
    tableId,
    method,
    reference,
    securityCode,
    operationDate,
    amount,
    lines,
    receivedAmount,
    changeAmount,
    payments
  ) => {
    try {
      let mappedMethod = method ? method.toUpperCase() : "CASH"
      if (mappedMethod === "EFECTIVO" || mappedMethod === "CASH") mappedMethod = "CASH"
      else if (mappedMethod === "YAPE") mappedMethod = "YAPE"
      else if (mappedMethod === "PLIN") mappedMethod = "PLIN"
      else mappedMethod = "CASH"

      const formattedLines = lines?.map((l) => ({
        productId: typeof l.productId === "number" ? l.productId : undefined,
        productName: l.name,
        unitPrice: l.price,
        quantity: l.qty,
        notes: l.notes,
      }))

      const formattedPayments = payments?.map((p) => {
        let pMethod = p.method ? String(p.method).toUpperCase() : "CASH"
        if (pMethod === "EFECTIVO" || pMethod === "CASH") pMethod = "CASH"
        else if (pMethod === "YAPE") pMethod = "YAPE"
        else if (pMethod === "PLIN") pMethod = "PLIN"
        return {
          method: pMethod as "CASH" | "YAPE" | "PLIN",
          amount: Number(p.amount) || 0,
          receivedAmount: p.receivedAmount != null ? Number(p.receivedAmount) : undefined,
          changeAmount: p.changeAmount != null ? Number(p.changeAmount) : undefined,
          reference: p.reference?.trim() || undefined,
          securityCode: p.securityCode?.trim() || undefined,
          operationDate: p.operationDate?.trim() || undefined,
        }
      })

      const table = get().tables.find((t) => t.id === tableId)
      const order = get().orders[tableId]
      const cName =
        table?.customerName ||
        table?.customer?.name ||
        order?.customerName ||
        order?.customer?.name
      const cDni =
        table?.customerDni ||
        table?.customer?.dni ||
        order?.customerDni ||
        order?.customer?.dni

      const closePayload: any = {
        method: mappedMethod,
        reference: reference?.trim() || undefined,
        securityCode: securityCode?.trim() || undefined,
        operationDate: operationDate?.trim() || undefined,
        amount: Number(amount) || 0,
        lines: formattedLines,
        receivedAmount: receivedAmount != null ? Number(receivedAmount) : undefined,
        changeAmount: changeAmount != null ? Number(changeAmount) : undefined,
        customerName: cName || undefined,
        customerDni: cDni || undefined,
      }

      if (formattedPayments && formattedPayments.length > 1) {
        closePayload.payments = formattedPayments
      }

      try {
        await closeTableApi(token, tableId, closePayload)
      } catch (apiErr: any) {
        // Fallback: Si el backend rechaza `payments` u otra propiedad opcional, reintentar con el payload básico
        if (closePayload.payments) {
          delete closePayload.payments
          await closeTableApi(token, tableId, closePayload)
        } else {
          throw apiErr
        }
      }

      set((state) => {
        const updatedTables = state.tables.map((t) =>
          t.id === tableId
            ? {
                ...t,
                status: "libre" as TableStatus,
                waiter: undefined,
                customer: undefined,
                customerName: undefined,
                customerDni: undefined,
              }
            : t
        )
        const newOrders = { ...state.orders }
        delete newOrders[tableId]

        return {
          tables: updatedTables,
          orders: newOrders,
          activeTableId: null,
          subview: "grid",
        }
      })
      return true
    } catch (error) {
      console.error("Error cerrando mesa:", error)
      return false
    }
  },

  combineTablesAsync: async (token, mainTableId, joinedTableId) => {
    try {
      await combineTablesApi(token, mainTableId, joinedTableId)
      await get().fetchData(token)
      return true
    } catch (error) {
      console.error("Error combinando mesas:", error)
      return false
    }
  },

  uncombineTableAsync: async (token, tableId) => {
    try {
      await uncombineTableApi(token, tableId)
      await get().fetchData(token)
      return true
    } catch (error) {
      console.error("Error desagrupando mesa:", error)
      return false
    }
  },

  fetchTableHistory: async (token, tableId, period = "today") => {
    try {
      return await getTableHistoryApi(token, tableId, period)
    } catch (error) {
      console.error("Error obteniendo historial de mesa:", error)
      return []
    }
  },
}))
