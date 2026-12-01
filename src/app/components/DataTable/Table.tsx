'use client'

import { StableTable } from './StableTable'
import { stableColumns } from './columns'
import type { BedData, Coordinate } from '../../lib/types'

interface DataTableProps {
  data: BedData[]
  sharedCoordinate?: Coordinate
  columnFilters: Record<string, string>
  onColumnFilter: (columnId: string, value: string) => void
  onExactMatchToggle: (columnId: string, isExact: boolean) => void
  exactMatchModes: Record<string, boolean>
}

export function DataTable(props: DataTableProps) {
  return <StableTable columns={stableColumns} {...props} />
}
