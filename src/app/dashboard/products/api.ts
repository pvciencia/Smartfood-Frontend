import {
  ProductCategory,
  Product,
  CreateProductCategoryPayload,
  CreateProductPayload,
  UpdateProductPayload,
  CreateComboPayload,
  NextComboNameResponse,
} from "./type"
import { fetchWithAuth } from "@/app/auth/fetch-with-auth"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"


// Categories
export async function getProductCategoriesApi(token: string): Promise<ProductCategory[]> {
  try {
    return await fetchWithAuth(`${API_URL}/products/categories`, token)
  } catch {
    return []
  }
}

export async function createProductCategoryApi(
  token: string,
  payload: CreateProductCategoryPayload
): Promise<ProductCategory> {
  return fetchWithAuth(`${API_URL}/products/categories`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function deleteProductCategoryApi(
  token: string,
  id: number,
  force = false,
  reassignToCategoryId?: number
): Promise<{ success: boolean; message?: string }> {
  const queryParams = new URLSearchParams()
  if (force) queryParams.append("force", "true")
  if (reassignToCategoryId) queryParams.append("reassignToCategoryId", String(reassignToCategoryId))
  const queryString = queryParams.toString() ? `?${queryParams.toString()}` : ""

  return fetchWithAuth(`${API_URL}/products/categories/${id}${queryString}`, token, {
    method: "DELETE",
  })
}

export async function updateProductCategoryApi(
  token: string,
  id: number,
  payload: { isDishCategory?: boolean; isBodega?: boolean; name?: string }
): Promise<ProductCategory> {
  return fetchWithAuth(`${API_URL}/products/categories/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
}

// Products
export async function getProductsApi(
  token: string,
  categoryId?: number,
  search?: string
): Promise<Product[]> {
  try {
    const queryParams = new URLSearchParams()
    if (categoryId) queryParams.append("categoryId", String(categoryId))
    if (search) queryParams.append("search", search)
    const queryString = queryParams.toString() ? `?${queryParams.toString()}` : ""

    return await fetchWithAuth(`${API_URL}/products${queryString}`, token)
  } catch {
    return []
  }
}

export async function createProductApi(
  token: string,
  payload: CreateProductPayload
): Promise<Product> {
  return fetchWithAuth(`${API_URL}/products`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function updateProductApi(
  token: string,
  id: number | string,
  payload: UpdateProductPayload
): Promise<Product> {
  return fetchWithAuth(`${API_URL}/products/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
}

export async function patchProductStockApi(
  token: string,
  id: number | string,
  stock: number
): Promise<Product> {
  return fetchWithAuth(`${API_URL}/products/${id}/stock`, token, {
    method: "PATCH",
    body: JSON.stringify({ stock }),
  })
}

export async function deleteProductApi(token: string, id: number | string): Promise<void> {
  return fetchWithAuth(`${API_URL}/products/${id}`, token, {
    method: "DELETE",
  })
}

export async function toggleDailySpecialApi(
  token: string,
  id: number | string,
  isDailySpecial: boolean,
  dailyShift?: string,
  isDailyExtra?: boolean
): Promise<Product> {
  return fetchWithAuth(`${API_URL}/products/${id}/daily-special`, token, {
    method: "PATCH",
    body: JSON.stringify({ isDailySpecial, dailyShift, isDailyExtra }),
  })
}

export async function toggleSoldOutApi(
  token: string,
  id: number | string,
  isSoldOut: boolean
): Promise<Product> {
  return fetchWithAuth(`${API_URL}/products/${id}/sold-out`, token, {
    method: "PATCH",
    body: JSON.stringify({ isSoldOut }),
  })
}

export async function toggleHiddenApi(
  token: string,
  id: number | string,
  isHidden: boolean
): Promise<Product> {
  return fetchWithAuth(`${API_URL}/products/${id}/hidden`, token, {
    method: "PATCH",
    body: JSON.stringify({ isHidden }),
  })
}

// Combos
export async function getNextComboNameApi(token: string): Promise<NextComboNameResponse> {
  return fetchWithAuth(`${API_URL}/products/combos/next-name`, token)
}

export async function createComboApi(
  token: string,
  payload: CreateComboPayload
): Promise<any> {
  return fetchWithAuth(`${API_URL}/products/combos`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

