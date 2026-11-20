import {
  Floor,
  Table,
  CreateFloorPayload,
  CreateTablePayload,
  CreateRoundPayload,
  CloseTablePayload,
} from "./type"
import { fetchWithAuth } from "@/app/auth/fetch-with-auth"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"


// Floors
export async function getFloorsApi(token: string): Promise<Floor[]> {
  try {
    return await fetchWithAuth(`${API_URL}/tables/floors`, token)
  } catch {
    return []
  }
}

export async function createFloorApi(token: string, payload: CreateFloorPayload): Promise<Floor> {
  return fetchWithAuth(`${API_URL}/tables/floors`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function deleteFloorApi(token: string, id: number): Promise<void> {
  return fetchWithAuth(`${API_URL}/tables/floors/${id}`, token, {
    method: "DELETE",
  })
}

// Tables
export async function getTablesApi(token: string, floorId?: number): Promise<Table[]> {
  try {
    const query = floorId ? `?floorId=${floorId}` : ""
    return await fetchWithAuth(`${API_URL}/tables${query}`, token)
  } catch {
    return []
  }
}

export async function createTableApi(token: string, payload: CreateTablePayload): Promise<Table> {
  return fetchWithAuth(`${API_URL}/tables`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function deleteTableApi(token: string, id: number): Promise<void> {
  return fetchWithAuth(`${API_URL}/tables/${id}`, token, {
    method: "DELETE",
  })
}

export interface OpenTablePayload {
  customerDni?: string
  customerName?: string
  customerPhone?: string
  customerEmail?: string
}

export async function openTableApi(
  token: string,
  tableId: number,
  payload?: OpenTablePayload
): Promise<Table> {
  return fetchWithAuth(`${API_URL}/tables/${tableId}/open`, token, {
    method: "POST",
    body: payload ? JSON.stringify(payload) : undefined,
  })
}

export async function updateTableCustomerApi(
  token: string,
  tableId: number,
  payload: OpenTablePayload
): Promise<Table> {
  return fetchWithAuth(`${API_URL}/tables/${tableId}/customer`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
}

export async function addRoundApi(
  token: string,
  tableId: number,
  payload: CreateRoundPayload
): Promise<Table> {
  return fetchWithAuth(`${API_URL}/tables/${tableId}/rounds`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function closeTableApi(
  token: string,
  tableId: number,
  payload: CloseTablePayload
): Promise<{ message: string; totalPaid: number }> {
  return fetchWithAuth(`${API_URL}/tables/${tableId}/close`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function combineTablesApi(
  token: string,
  mainTableId: number,
  joinedTableId: number
): Promise<Table> {
  return fetchWithAuth(`${API_URL}/tables/combine`, token, {
    method: "POST",
    body: JSON.stringify({ mainTableId, joinedTableId }),
  })
}

export async function uncombineTableApi(
  token: string,
  tableId: number
): Promise<{ message: string }> {
  return fetchWithAuth(`${API_URL}/tables/${tableId}/uncombine`, token, {
    method: "POST",
  })
}

export async function getTableHistoryApi(
  token: string,
  tableId: number,
  period: string = "today"
): Promise<any[]> {
  try {
    return await fetchWithAuth(`${API_URL}/tables/${tableId}/history?period=${period}`, token)
  } catch {
    return []
  }
}
