import { Product } from "./index"
export type { Product }

export type TableStatus = "libre" | "ocupada" | "en_cocina"

export type TableSubview = "grid" | "confirm" | "order" | "comanda" | "payment" | "history"

export interface Floor {
  id: number
  name: string
  _count?: { tables: number }
}

export interface SourceTable {
  id: number
  label: string
  floorId: number
}

export interface Customer {
  id?: number
  dni: string
  name: string
  phone?: string | null
  email?: string | null
  createdAt?: string | Date
  updatedAt?: string | Date
}

export type ReceiptType = "BOLETA" | "FACTURA" | "NOTA"

export interface Table {
  id: number
  label: string
  floorId: number
  floorName?: string
  status: TableStatus
  parentTableId?: number
  parentTableLabel?: string
  joinedTables?: { id: number; label: string }[]
  waiter?: string
  customer?: Customer
  customerName?: string
  customerDni?: string
  receiptType?: ReceiptType
  sourceTables?: SourceTable[]
  activeOrder?: TableOrder
}

export interface PaymentDetailItem {
  id?: number
  method: PaymentMethod | string
  amount: number
  receivedAmount?: number
  changeAmount?: number
  reference?: string
  securityCode?: string
  operationDate?: string
  cashierName?: string
  paidAt?: string | Date
}

export interface TableHistoryItem {
  id: number
  tableId: number
  tableLabel: string
  isGrouped: boolean
  combinedTableIds?: number[]
  openedAt: string | Date
  closedAt: string | Date
  totalAmount: number
  waiterName: string
  cashierName: string
  payment?: {
    method: string
    amount: number
    receivedAmount?: number
    changeAmount?: number
    reference?: string
    securityCode?: string
    operationDate?: string
    paidAt: string | Date
  }
  payments?: PaymentDetailItem[]
  lines: {
    id: number
    productId: number
    productName: string
    unitPrice: number
    quantity: number
    subtotal: number
    notes?: string
  }[]
}

export interface OrderLine {
  id: string
  productId: string | number | null
  name: string
  price: number
  qty: number
  dishEntry?: string
  dishMain?: string
  isMenu?: boolean
  notes?: string
  category?: string
  dishType?: "ENTRADA" | "FONDO"
  isDishCategory?: boolean
  isCombo?: boolean
  isDailyExtra?: boolean
  isDailySpecial?: boolean
  regularPrice?: number
}

export interface Round {
  id: string
  lines: OrderLine[]
  comandaNum?: number
  sentAt?: Date | string
}

export interface TableOrder {
  tableId: number
  waiter: string
  customer?: Customer
  customerName?: string
  customerDni?: string
  receiptType?: ReceiptType
  rounds: Round[]
  draftLines: OrderLine[]
  openedAt?: Date | string
  totalAmount?: number
}

export type PaymentMethod = "efectivo" | "yape" | "plin"

export interface PaymentInfo {
  method: PaymentMethod | string
  amount?: number
  received?: number
  change?: number
  reference?: string
  securityCode?: string
  operationDate?: string
  paymentDate?: string
  paymentTime?: string
  receiptType?: ReceiptType
  payments?: PaymentDetailItem[]
}

export interface ClosedComanda {
  id: string
  tableId: number
  tableLabel: string
  floorName: string
  waiter: string
  customer?: Customer
  customerName?: string
  customerDni?: string
  receiptType?: ReceiptType
  cashierName?: string
  isGrouped?: boolean
  lines: OrderLine[]
  total: number
  closedAt: Date | string
  payment?: PaymentInfo
  payments?: PaymentDetailItem[]
}

export interface SplitAccount {
  id: string
  label: string
  lines: OrderLine[]
  payment?: PaymentInfo
  isPaid: boolean
}
