import React from "react"
import { TableStatus } from "@/types/table"
import { Badge } from "@/components/ui/badge"

interface TableStatusBadgeProps {
  status: TableStatus | string
  className?: string
}

export const TableStatusBadge: React.FC<TableStatusBadgeProps> = ({
  status,
  className = "",
}) => {
  const normalized = (status || "").toString().toLowerCase()

  const configMap = {
    libre: {
      label: "Disponible",
      variant: "success" as const,
      dot: "bg-emerald-500",
    },
    free: {
      label: "Disponible",
      variant: "success" as const,
      dot: "bg-emerald-500",
    },
    disponible: {
      label: "Disponible",
      variant: "success" as const,
      dot: "bg-emerald-500",
    },
    ocupada: {
      label: "Ocupada",
      variant: "warning" as const,
      dot: "bg-amber-500",
    },
    occupied: {
      label: "Ocupada",
      variant: "warning" as const,
      dot: "bg-amber-500",
    },
    en_cocina: {
      label: "Ocupada",
      variant: "primary" as const,
      dot: "bg-[#F39200] animate-pulse",
    },
    kitchen: {
      label: "Ocupada",
      variant: "primary" as const,
      dot: "bg-[#F39200] animate-pulse",
    },
  }

  const config = configMap[normalized as keyof typeof configMap] || configMap.libre

  return (
    <Badge variant={config.variant} className={className}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </Badge>
  )
}
