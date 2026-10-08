import { fetchWithAuth } from "@/app/auth/fetch-with-auth"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"

export interface PrinterConfig {
  ip: string
  port: number
  paperWidth: number
}

export interface ComandaLinePayload {
  qty: number
  name: string
  dishEntry?: string
  dishMain?: string
  notes?: string
}

export interface PrintComandaPayload {
  tableLabel: string
  roundNumber: number
  comandaNum?: number
  waiter: string
  sentAt?: string
  lines: ComandaLinePayload[]
}

export interface TicketLinePayload {
  productName: string
  quantity: number
  unitPrice: number
  subtotal: number
  notes?: string
}

export interface TicketPaymentItemPayload {
  method: string
  amount: number
  receivedAmount?: number
  changeAmount?: number
  reference?: string
  securityCode?: string
  operationDate?: string
}

export interface PrintTicketPayload {
  tableLabel: string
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
  }
  payments?: TicketPaymentItemPayload[]
  lines: TicketLinePayload[]
}

export function normalizeBridgeUrl(rawUrl?: string): string {
  let url = (rawUrl || getSavedPrintBridgeUrl()).trim()
  if (!url) return "http://localhost:3333"
  // If user entered IP or hostname without protocol (e.g. "192.168.1.113:3333" or "localhost:3333")
  if (!/^https?:\/\//i.test(url)) {
    url = `http://${url}`
  }
  return url.replace(/\/+$/, "")
}

export function getSavedPrintBridgeUrl(): string {
  if (typeof window === "undefined") return "http://localhost:3333"
  const raw = localStorage.getItem("foodcore_print_bridge_url") || "http://localhost:3333"
  return normalizeBridgeUrl(raw)
}

export function savePrintBridgeUrl(url: string) {
  if (typeof window !== "undefined") {
    const normalized = normalizeBridgeUrl(url)
    localStorage.setItem("foodcore_print_bridge_url", normalized)
  }
}

export async function fetchBridgeStatus(bridgeUrl?: string): Promise<{
  status: string
  service: string
  printerIp: string
  printerPort: number
  paperWidth: number
  httpPort: number
  configFile?: string
} | null> {
  const url = normalizeBridgeUrl(bridgeUrl)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 2500)

  try {
    const res = await fetch(`${url}/status`, {
      method: "GET",
      signal: controller.signal,
    })
    clearTimeout(timeoutId)
    if (!res.ok) return null
    return await res.json()
  } catch {
    clearTimeout(timeoutId)
    return null
  }
}

export async function updateBridgeConfig(
  bridgeUrl: string,
  config: { printerIp?: string; printerPort?: number; paperWidth?: number; ip?: string; port?: number }
): Promise<{ success: boolean; message?: string; config?: any }> {
  const url = normalizeBridgeUrl(bridgeUrl)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 3000)

  try {
    const res = await fetch(`${url}/config`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
      signal: controller.signal,
    })
    clearTimeout(timeoutId)
    const data = await res.json().catch(() => ({}))
    return { success: res.ok, message: data.message, config: data.config }
  } catch (error: any) {
    clearTimeout(timeoutId)
    return { success: false, message: error.message }
  }
}

export async function printDirectViaBridge(
  endpoint: "/print/comanda" | "/print/ticket" | "/print/test",
  payload: any = {}
): Promise<{ success: boolean; message: string; printerIp?: string }> {
  const cleanUrl = getSavedPrintBridgeUrl()

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 4500)

  try {
    const res = await fetch(`${cleanUrl}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
    clearTimeout(timeoutId)
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(data.message || `Error del Print Bridge (HTTP ${res.status})`)
    }
    return { success: true, message: data.message || "Impresión enviada con éxito", printerIp: data.printerIp }
  } catch (error: any) {
    clearTimeout(timeoutId)
    throw error
  }
}

export async function getPrinterConfigApi(token: string): Promise<PrinterConfig> {
  return fetchWithAuth(`${API_URL}/printer/config`, token)
}

export async function updatePrinterConfigApi(
  token: string,
  config: { ip: string; port: number; paperWidth?: number }
): Promise<{ success: boolean; message: string; config: PrinterConfig }> {
  return fetchWithAuth(`${API_URL}/printer/config`, token, {
    method: "PUT",
    body: JSON.stringify(config),
  })
}

export async function testPrinterConnectionApi(
  token: string,
  ip?: string,
  port?: number
): Promise<{ success: boolean; message: string }> {
  return fetchWithAuth(`${API_URL}/printer/test`, token, {
    method: "POST",
    body: JSON.stringify({ ip, port }),
  })
}

export async function printComandaApi(
  token: string,
  payload: PrintComandaPayload
): Promise<{ success: boolean; message: string }> {
  return fetchWithAuth(`${API_URL}/printer/comanda`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function printTicketApi(
  token: string,
  payload: PrintTicketPayload
): Promise<{ success: boolean; message: string }> {
  return fetchWithAuth(`${API_URL}/printer/ticket`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}
