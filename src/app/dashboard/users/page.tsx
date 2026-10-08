"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  Edit2,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  Users as UsersIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/app/auth/useAuth"
import { createUserApi, deleteUserApi, getUsersApi, updateUserApi } from "./api"
import { DeleteUserDialog } from "./components/DeleteUserDialog"
import { UserModal } from "./components/UserModal"
import { CreateUserPayload, UpdateUserPayload, UserItem } from "./type"
import { DataTablePagination } from "@/components/ui/data-table-pagination"

export default function UsersPage() {
  const router = useRouter()
  const { accessToken, user, isAuthenticated, hasHydrated } = useAuth()

  const [users, setUsers] = useState<UserItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [userToDelete, setUserToDelete] = useState<UserItem | null>(null)

  const loadUsers = async () => {
    if (!accessToken) return
    setLoading(true)
    setError(null)

    try {
      const data = await getUsersApi(accessToken)
      setUsers(data)
    } catch (err: any) {
      setError(err.message || "Error al cargar la lista de usuarios")
    } fontFinally: {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (hasHydrated && accessToken && user?.role === "ADMIN") {
      loadUsers()
    } else if (hasHydrated && accessToken && user?.role !== "ADMIN") {
      setLoading(false)
    }
  }, [hasHydrated, accessToken, user])

  // If unauthenticated or role is not ADMIN
  if (!hasHydrated) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3 text-purple-400">
        <Loader2 className="w-8 h-8 animate-spin" />
        <span className="text-xs text-zinc-400">Cargando módulo de usuarios...</span>
      </div>
    )
  }

  if (user?.role !== "ADMIN") {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
          Acceso Restringido
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md mt-2">
          Este apartado de administración de usuarios está disponible únicamente para cuentas con rol de <span className="font-semibold text-purple-500">Administrador</span>.
        </p>
        <Button
          onClick={() => router.push("/dashboard/tables")}
          className="mt-6 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl px-6"
        >
          Volver a Mesas
        </Button>
      </div>
    )
  }

  const handleCreateOrUpdate = async (
    payload: CreateUserPayload | UpdateUserPayload
  ) => {
    if (!accessToken) return

    if (selectedUser) {
      // Edit mode
      await updateUserApi(accessToken, selectedUser.id, payload as UpdateUserPayload)
    } else {
      // Create mode
      await createUserApi(accessToken, payload as CreateUserPayload)
    }

    await loadUsers()
  }

  const handleDeleteUser = async (id: number) => {
    if (!accessToken) return
    await deleteUserApi(accessToken, id)
    await loadUsers()
  }

  // Filtered users
  const filteredUsers = users.filter((u) => {
    const fullName = `${u.firstName || ""} ${u.lastName || ""}`.toLowerCase()
    const search = searchTerm.toLowerCase()
    return (
      fullName.includes(search) ||
      u.email.toLowerCase().includes(search) ||
      u.role.toLowerCase().includes(search)
    )
  })

  // Pagination Math
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize))
  const startIndex = (currentPage - 1) * pageSize
  const paginatedUsers = filteredUsers.slice(startIndex, startIndex + pageSize)

  // Counters
  const adminCount = users.filter((u) => u.role === "ADMIN").length
  const employeeCount = users.filter((u) => u.role === "USER").length

  return (
    <div className="p-4 sm:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header Title Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-950/50 border border-purple-200/60 dark:border-purple-800/40 text-purple-700 dark:text-purple-300 text-xs font-semibold mb-2">
            <Shield className="w-3.5 h-3.5" />
            <span>Administración de Accesos</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
            Gestión de Usuarios
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Administra los miembros del equipo, asigna roles y gestiona contraseñas.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={loadUsers}
            disabled={loading}
            className="rounded-xl border-zinc-200 dark:border-zinc-800"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            <span>Actualizar</span>
          </Button>

          <Button
            onClick={() => {
              setSelectedUser(null)
              setIsModalOpen(true)
            }}
            className="bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-lg shadow-purple-600/30"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            <span>Nuevo Usuario</span>
          </Button>
        </div>
      </div>

      {/* Quick Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-sm rounded-2xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Total Usuarios
            </div>
            <div className="text-2xl font-black text-zinc-900 dark:text-white mt-1">
              {users.length}
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/60 border border-purple-200/60 dark:border-purple-800/40 text-purple-600 dark:text-purple-300 flex items-center justify-center font-bold">
            <UsersIcon className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-sm rounded-2xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Administradores
            </div>
            <div className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1">
              {adminCount}
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950/80 border border-purple-300/60 dark:border-purple-700/40 text-purple-600 dark:text-purple-300 flex items-center justify-center font-bold">
            <Shield className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-sm rounded-2xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Empleados
            </div>
            <div className="text-2xl font-black text-zinc-700 dark:text-zinc-300 mt-1">
              {employeeCount}
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 flex items-center justify-center font-bold">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 shadow-xl shadow-purple-950/5 rounded-3xl overflow-hidden">
        {/* Search Bar */}
        <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex items-center justify-between">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 dark:text-zinc-500 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nombre o correo..."
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-xl text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-purple-600 dark:focus:border-purple-500 focus:ring-4 focus:ring-purple-600/15 transition-all"
            />
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="m-5 p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/50 text-red-700 dark:text-red-300 text-xs font-medium">
            {error}
          </div>
        )}

        {/* Table Content */}
        {loading ? (
          <div className="py-16 text-center text-purple-400 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin" />
            <span className="text-xs text-zinc-400 font-medium">Cargando usuarios...</span>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center text-zinc-400 space-y-2">
            <UsersIcon className="w-10 h-10 mx-auto text-zinc-300 dark:text-zinc-600" />
            <p className="text-sm font-semibold">No se encontraron usuarios</p>
            <p className="text-xs text-zinc-500">Prueba ajustando los términos de búsqueda</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/40 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  <th className="py-4 px-6">Usuario</th>
                  <th className="py-4 px-6">Correo</th>
                  <th className="py-4 px-6">Rol</th>
                  <th className="py-4 px-6">Fecha Registro</th>
                  <th className="py-4 px-6 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/60 font-medium">
                {paginatedUsers.map((u) => {
                  const fullName = `${u.firstName || ""} ${u.lastName || ""}`.trim() || "Sin nombre"
                  const isAdmin = u.role === "ADMIN"

                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-purple-50/30 dark:hover:bg-purple-950/10 transition-colors"
                    >
                      {/* Name & Avatar */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                            isAdmin
                              ? "bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-300/50 dark:border-purple-800/40"
                              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700"
                          }`}>
                            {fullName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="block font-bold text-zinc-900 dark:text-white">
                              {fullName}
                            </span>
                            <span className="block text-[11px] text-zinc-400 font-normal">
                              ID: #{u.id}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="py-4 px-6 text-zinc-700 dark:text-zinc-300">
                        {u.email}
                      </td>

                      {/* Role Badge */}
                      <td className="py-4 px-6">
                        {isAdmin ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-950/80 border border-purple-300/60 dark:border-purple-800/50 text-purple-800 dark:text-purple-300 text-xs font-bold shadow-xs">
                            <Shield className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                            <span>Administrador</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold">
                            <UserCheck className="w-3 h-3 text-zinc-500" />
                            <span>Empleado</span>
                          </span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="py-4 px-6 text-xs text-zinc-500 dark:text-zinc-400">
                        {new Date(u.createdAt).toLocaleDateString("es-ES", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedUser(u)
                              setIsModalOpen(true)
                            }}
                            title="Editar usuario"
                            className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/50 transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => {
                              setUserToDelete(u)
                              setIsDeleteDialogOpen(true)
                            }}
                            title="Eliminar usuario"
                            className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <DataTablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filteredUsers.length}
          onPageChange={(page) => setCurrentPage(page)}
          onPageSizeChange={(size) => setPageSize(size)}
          pageSizeOptions={[10, 20, 30]}
        />
      </div>

      {/* Modals */}
      <UserModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleCreateOrUpdate}
        initialData={selectedUser}
      />

      <DeleteUserDialog
        isOpen={isDeleteDialogOpen}
        user={userToDelete}
        onClose={() => {
          setIsDeleteDialogOpen(false)
          setUserToDelete(null)
        }}
        onConfirm={handleDeleteUser}
      />
    </div>
  )
}
