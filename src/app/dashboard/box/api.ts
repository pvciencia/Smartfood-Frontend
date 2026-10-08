import { BoxSummary, BoxClosedComanda } from "./type"
import { fetchWithAuth } from "@/app/auth/fetch-with-auth"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"


export async function getBoxSummaryApi(token: string): Promise<BoxSummary> {
  return fetchWithAuth(`${API_URL}/box/summary`, token)
}

export async function getClosedComandasApi(
  token: string,
  method?: string,
  waiterId?: string
): Promise<BoxClosedComanda[]> {
  const queryParams = new URLSearchParams()
  if (method) queryParams.append("method", method)
  if (waiterId) queryParams.append("waiterId", waiterId)
  const queryString = queryParams.toString() ? `?${queryParams.toString()}` : ""

  return fetchWithAuth(`${API_URL}/box/comandas${queryString}`, token)
}

export async function getComandaDetailApi(
  token: string,
  id: number
): Promise<BoxClosedComanda> {
  return fetchWithAuth(`${API_URL}/box/comandas/${id}`, token)
}

export async function resetBoxApi(
  token: string
): Promise<{ message: string; archivedOrdersCount: number; totalRevenueArchived: number }> {
  return fetchWithAuth(`${API_URL}/box/reset`, token, {
    method: "POST",
  })
}

