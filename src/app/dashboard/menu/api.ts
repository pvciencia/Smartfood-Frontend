import { Product } from "../products/type"
import { fetchWithAuth } from "@/app/auth/fetch-with-auth"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"

export interface CategorizedMenuSection {
  category: string
  items: Product[]
}

export interface DailyMenuResponse {
  dailyMenuPrice?: number
  dailySpecials: Product[]
  entries?: Product[]
  mainDishes?: Product[]
  permanentProducts: Product[]
  shifts: {
    almuerzo: Product[]
    cena: Product[]
  }
}

export interface PublicMenuResponse {
  dailyMenuPrice?: number
  dailySpecials: Product[]
  entries?: Product[]
  mainDishes?: Product[]
  permanentProducts: Product[]
  categorizedMenu: CategorizedMenuSection[]
  shifts: {
    almuerzo: Product[]
    cena: Product[]
  }
}

export async function getMenuSettingsApi(token: string): Promise<{ dailyMenuPrice: number }> {
  return fetchWithAuth(`${API_URL}/menu/settings`, token)
}

export async function updateMenuSettingsApi(
  token: string,
  dailyMenuPrice: number
): Promise<{ dailyMenuPrice: number }> {
  return fetchWithAuth(`${API_URL}/menu/settings`, token, {
    method: "PATCH",
    body: JSON.stringify({ dailyMenuPrice }),
  })
}

export async function getDailyMenuApi(token: string): Promise<DailyMenuResponse> {
  return fetchWithAuth(`${API_URL}/menu/daily`, token)
}

export async function getPublicMenuApi(): Promise<PublicMenuResponse> {
  const res = await fetch(`${API_URL}/menu/public`, {
    cache: "no-store",
  })
  if (!res.ok) {
    throw new Error("Error al obtener la carta pública")
  }
  return res.json()
}

export function getPublicMenuPdfUrl(): string {
  return `${API_URL}/menu/public/pdf?t=${Date.now()}`
}

