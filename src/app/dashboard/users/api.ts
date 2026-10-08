import { CreateUserPayload, UpdateUserPayload, UserItem } from "./type"
import { fetchWithAuth } from "@/app/auth/fetch-with-auth"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"


export async function getUsersApi(accessToken: string): Promise<UserItem[]> {
  return fetchWithAuth(`${API_BASE_URL}/users`, accessToken, {
    method: "GET",
  })
}

export async function createUserApi(
  accessToken: string,
  payload: CreateUserPayload
): Promise<UserItem> {
  return fetchWithAuth(`${API_BASE_URL}/users`, accessToken, {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function updateUserApi(
  accessToken: string,
  id: number,
  payload: UpdateUserPayload
): Promise<UserItem> {
  return fetchWithAuth(`${API_BASE_URL}/users/${id}`, accessToken, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
}

export async function deleteUserApi(
  accessToken: string,
  id: number
): Promise<void> {
  return fetchWithAuth(`${API_BASE_URL}/users/${id}`, accessToken, {
    method: "DELETE",
  })
}
