import {
  SupplyCategory,
  Supply,
  CreateSupplyCategoryPayload,
  CreateSupplyPayload,
  UpdateStockPayload,
  RestockSupplyPayload,
} from "./type"
import { fetchWithAuth } from "@/app/auth/fetch-with-auth"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"


// Supply Categories
export async function getSupplyCategoriesApi(token: string): Promise<SupplyCategory[]> {
  try {
    return await fetchWithAuth(`${API_URL}/store/categories`, token)
  } catch {
    return []
  }
}

export async function createSupplyCategoryApi(
  token: string,
  payload: CreateSupplyCategoryPayload
): Promise<SupplyCategory> {
  return fetchWithAuth(`${API_URL}/store/categories`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function deleteSupplyCategoryApi(
  token: string,
  id: number,
  force = false,
  reassignToCategoryId?: number
): Promise<{ success: boolean; message?: string }> {
  const queryParams = new URLSearchParams()
  if (force) queryParams.append("force", "true")
  if (reassignToCategoryId) queryParams.append("reassignToCategoryId", String(reassignToCategoryId))
  const queryString = queryParams.toString() ? `?${queryParams.toString()}` : ""

  return fetchWithAuth(`${API_URL}/store/categories/${id}${queryString}`, token, {
    method: "DELETE",
  })
}

export async function updateSupplyCategoryApi(
  token: string,
  id: number,
  name: string
): Promise<SupplyCategory> {
  return fetchWithAuth(`${API_URL}/store/categories/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  })
}

// Supplies
export async function getSuppliesApi(token: string, categoryId?: number): Promise<Supply[]> {
  try {
    const query = categoryId ? `?categoryId=${categoryId}` : ""
    return await fetchWithAuth(`${API_URL}/store/supplies${query}`, token)
  } catch {
    return []
  }
}

export async function createSupplyApi(
  token: string,
  payload: CreateSupplyPayload
): Promise<Supply> {
  return fetchWithAuth(`${API_URL}/store/supplies`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function updateSupplyStockApi(
  token: string,
  id: number | string,
  payload: UpdateStockPayload
): Promise<Supply> {
  return fetchWithAuth(`${API_URL}/store/supplies/${id}/stock`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
}

export async function restockSupplyApi(
  token: string,
  id: number | string,
  payload: RestockSupplyPayload
): Promise<Supply> {
  return fetchWithAuth(`${API_URL}/store/supplies/${id}/restock`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function deleteSupplyApi(token: string, id: number | string): Promise<void> {
  return fetchWithAuth(`${API_URL}/store/supplies/${id}`, token, {
    method: "DELETE",
  })
}
