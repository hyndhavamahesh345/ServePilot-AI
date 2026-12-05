'use client';

import { useMemo, useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { ArrowUpDown, Edit2, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LowStockAlert } from '@/components/shared/LowStockAlert';
import { formatCurrency, formatNumber } from '@/lib/utils/format';

export function InventoryTable({ items = [], currency = 'INR', onEdit, onViewHistory }) {
  const [sorting, setSorting] = useState([]);

  const columns = useMemo(
    () => [
      {
        accessorKey: 'name',
        header: 'Product Name',
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-[#111318]">{row.original.name}</p>
            {row.original.suppliers?.name && (
              <p className="text-[11px] text-[#787c87]">
                Pref: {row.original.suppliers.name}
              </p>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'category',
        header: 'Category',
        cell: ({ row }) => (
          <span className="rounded-md border border-[#111318]/10 bg-[#FAF9F6] px-2 py-0.5 text-xs font-medium text-[#575b66]">
            {row.original.category}
          </span>
        ),
      },
      {
        accessorKey: 'available_quantity',
        header: 'Available',
        cell: ({ row }) => (
          <span className="font-semibold font-mono tabular-nums text-[#111318]">
            {formatNumber(row.original.available_quantity, 2)} {row.original.unit}
          </span>
        ),
      },
      {
        accessorKey: 'minimum_stock',
        header: 'Min stock',
        cell: ({ row }) => (
          <span className="font-mono tabular-nums text-[#575b66]">
            {formatNumber(row.original.minimum_stock, 2)} {row.original.unit}
          </span>
        ),
      },
      {
        accessorKey: 'last_purchase_price',
        header: 'Last price',
        cell: ({ row }) => (
          <span className="font-mono tabular-nums text-[#111318]">
            {formatCurrency(row.original.last_purchase_price, currency)}/{row.original.unit}
          </span>
        ),
      },
      {
        id: 'stock_value',
        header: 'Stock value',
        accessorFn: (row) =>
          Number(row.available_quantity || 0) * Number(row.last_purchase_price || 0),
        cell: ({ getValue }) => (
          <span className="font-semibold font-mono tabular-nums text-[#111318]">
            {formatCurrency(getValue(), currency)}
          </span>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <LowStockAlert
            currentQty={row.original.available_quantity}
            minQty={row.original.minimum_stock}
            unit={row.original.unit}
          />
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              title="View stock & price history"
              onClick={() => onViewHistory?.(row.original)}
            >
              <History className="h-4 w-4 text-slate-500" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Edit ingredient"
              onClick={() => onEdit?.(row.original)}
            >
              <Edit2 className="h-4 w-4 text-slate-500" />
            </Button>
          </div>
        ),
      },
    ],
    [currency, onEdit, onViewHistory]
  );

  const table = useReactTable({
    data: items,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="border-b border-[#111318]/8 bg-[#FAF9F6] text-xs text-[#787c87]">
              {hg.headers.map((header) => (
                <th key={header.id} className="px-4 py-3 font-medium">
                  {header.isPlaceholder ? null : header.column.getCanSort() ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 hover:text-[#111318] cursor-pointer"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      <ArrowUpDown className="h-3 w-3" strokeWidth={1.5} />
                    </button>
                  ) : (
                    flexRender(header.column.columnDef.header, header.getContext())
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-[#111318]/6">
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="hover:bg-[#FAF9F6] transition-colors">
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="px-4 py-3">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
