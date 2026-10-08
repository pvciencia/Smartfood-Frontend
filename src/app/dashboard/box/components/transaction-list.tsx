"use client"

import React, { useState, useEffect } from "react"
import { History } from "lucide-react"
import { ClosedComanda } from "@/types"
import { Card } from "@/components/ui/card"
import { TransactionItem } from "./transaction-item"
import { DataTablePagination } from "@/components/ui/data-table-pagination"

interface TransactionListProps {
  history: ClosedComanda[]
  onViewReceipt: (comanda: ClosedComanda) => void
  onReprint: (comanda: ClosedComanda) => void
}

export const TransactionList: React.FC<TransactionListProps> = ({
  history,
  onViewReceipt,
  onReprint,
}) => {
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  useEffect(() => {
    setCurrentPage(1)
  }, [history.length])

  if (history.length === 0) {
    return (
      <Card className="p-12 text-center border-dashed">
        <History className="w-10 h-10 text-zinc-300 dark:text-zinc-700 mx-auto mb-3" />
        <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300">
          Sin registros de cobros aún
        </h3>
        <p className="text-xs text-zinc-500 mt-1">
          Las comandas que sean cobradas y cerradas en las mesas aparecerán listadas aquí.
        </p>
      </Card>
    )
  }

  const totalPages = Math.max(1, Math.ceil(history.length / pageSize))
  const startIndex = (currentPage - 1) * pageSize
  const paginatedHistory = history.slice(startIndex, startIndex + pageSize)

  return (
    <Card className="p-0 overflow-hidden divide-y divide-zinc-100 dark:divide-zinc-800">
      <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {paginatedHistory.map((comanda) => (
          <TransactionItem
            key={comanda.id}
            comanda={comanda}
            onViewReceipt={onViewReceipt}
            onReprint={onReprint}
          />
        ))}
      </div>

      <DataTablePagination
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        totalItems={history.length}
        onPageChange={(page) => setCurrentPage(page)}
        onPageSizeChange={(size) => setPageSize(size)}
        pageSizeOptions={[10, 20, 30]}
      />
    </Card>
  )
}
