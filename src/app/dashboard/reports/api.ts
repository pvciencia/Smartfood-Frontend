import { fetchWithAuth } from "@/app/auth/fetch-with-auth"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"

export interface CustomerReportResponse {
  business: {
    name: string
    subtitle: string
    ruc: string
    address: string
    phone: string
  }
  period: {
    from: string
    to: string
    generatedAt: string
  }
  summary: {
    uniqueCustomers: number
    totalVisits: number
    visitsPerCustomer: string
    totalSpent: number
    mostFrequentCustomer: {
      name: string
      visits: number
    }
  }
  topCustomers: {
    name: string
    dni: string
    visits: number
    totalSpent: number
  }[]
  details: {
    id: number | string
    customerName: string
    customerDni: string
    date: string
    serviceOrTable: string
    status: string
    total: number
  }[]
}

export interface SalesReportResponse {
  business: {
    name: string
    subtitle: string
    ruc: string
    address: string
    phone: string
  }
  period: {
    from: string
    to: string
    generatedAt: string
  }
  summary: {
    totalSales: number
    finalizedCount: number
    finalizedPercent: string
    cancelledCount: number
    cancelledPercent: string
    totalRevenue: number
    averageTicket: number
  }
  salesByMethodOrStatus: {
    name: string
    count: number
    total: number
  }[]
  salesByWaiter: {
    waiterName: string
    ordersCount: number
    finalizedCount: number
    totalRevenue: number
  }[]
  details: {
    id: number | string
    date: string
    customerName: string
    waiterOrTable: string
    serviceOrItems: string
    status: string
    total: number
  }[]
}

export async function getCustomersReportApi(
  token: string,
  from?: string,
  to?: string
): Promise<CustomerReportResponse> {
  const params = new URLSearchParams()
  if (from) params.append("from", from)
  if (to) params.append("to", to)
  const q = params.toString() ? `?${params.toString()}` : ""
  return fetchWithAuth(`${API_URL}/reports/customers${q}`, token)
}

export async function getSalesReportApi(
  token: string,
  from?: string,
  to?: string
): Promise<SalesReportResponse> {
  const params = new URLSearchParams()
  if (from) params.append("from", from)
  if (to) params.append("to", to)
  const q = params.toString() ? `?${params.toString()}` : ""
  return fetchWithAuth(`${API_URL}/reports/sales${q}`, token)
}

export async function downloadCustomersPdf(token: string, from?: string, to?: string) {
  const params = new URLSearchParams()
  if (from) params.append("from", from)
  if (to) params.append("to", to)
  const q = params.toString() ? `?${params.toString()}` : ""

  const response = await fetch(`${API_URL}/reports/customers/pdf${q}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    throw new Error("No se pudo generar el PDF de clientes")
  }

  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `reporte_clientes_${new Date().toISOString().slice(0, 10)}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.URL.revokeObjectURL(url)
}

export async function downloadSalesPdf(token: string, from?: string, to?: string) {
  const params = new URLSearchParams()
  if (from) params.append("from", from)
  if (to) params.append("to", to)
  const q = params.toString() ? `?${params.toString()}` : ""

  const response = await fetch(`${API_URL}/reports/sales/pdf${q}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    throw new Error("No se pudo generar el PDF de ventas")
  }

  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `reporte_ventas_${new Date().toISOString().slice(0, 10)}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.URL.revokeObjectURL(url)
}
