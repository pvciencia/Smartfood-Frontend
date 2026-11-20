import { fetchWithAuth } from "@/app/auth/fetch-with-auth"
import { Customer } from "@/types/table"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"

export async function searchCustomersApi(token: string, search?: string): Promise<Customer[]> {
  try {
    const q = search ? `?search=${encodeURIComponent(search)}` : ""
    return await fetchWithAuth(`${API_URL}/customers${q}`, token)
  } catch {
    return []
  }
}

export async function findCustomerByDniApi(token: string, dni: string): Promise<Customer | null> {
  try {
    return await fetchWithAuth(`${API_URL}/customers/dni/${encodeURIComponent(dni)}`, token)
  } catch {
    return null
  }
}

export async function upsertCustomerApi(
  token: string,
  payload: { dni: string; name: string; phone?: string; email?: string }
): Promise<Customer> {
  return fetchWithAuth(`${API_URL}/customers`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}
