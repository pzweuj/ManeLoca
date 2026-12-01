'use client'

import { useState } from 'react'
import type { BedData, Coordinate } from '../../lib/types'
import type { stableColumns } from './columns'

interface StableTableProps {
  columns: typeof stableColumns
  data: BedData[]
  sharedCoordinate?: Coordinate
  columnFilters: Record<string, string>
  onColumnFilter: (columnId: string, value: string) => void
  onExactMatchToggle: (columnId: string, isExact: boolean) => void
  exactMatchModes: Record<string, boolean>
}

const cellClass = 'px-4 py-2 whitespace-nowrap select-text'
const rowClass = 'border-b hover:bg-gray-50 select-text'

function AnnotationRows({ columns, data }: Pick<StableTableProps, 'columns' | 'data'>) {
  return data.map((row, index) => (
    <tr key={`${row.chrom}:${row.start}:${row.end}:${row.ensembl}:${row.location}:${index}`} className={rowClass}>
      {columns.map(({ id }) => <td key={id} className={cellClass}>{row[id]}</td>)}
    </tr>
  ))
}

function SharedRows({ columns, data, coordinate }: Pick<StableTableProps, 'columns' | 'data'> & { coordinate: Coordinate }) {
  const [expanded, setExpanded] = useState(false)
  const geneCount = new Set(data.map(row => row.symbol)).size
  const label = geneCount > 1 ? `${geneCount} genes` : `${data.length} annotations`
  const featureTypes = new Set(data.map(row => row.location.startsWith('exon') ? 'exon' : 'intron'))
  const location = featureTypes.size === 2 ? 'Exon / intron' : `Shared ${featureTypes.values().next().value}`

  return (
    <>
      <tr className={rowClass}>
        <td className={cellClass}>{coordinate.chrom}</td>
        <td className={cellClass}>{coordinate.pos}</td>
        <td className={cellClass}>{coordinate.pos}</td>
        <td className={cellClass}>{location}</td>
        <td className={cellClass}>
          <button
            type="button"
            onClick={() => setExpanded(current => !current)}
            aria-expanded={expanded}
            className="text-blue-600 hover:underline"
          >
            {label} <span aria-hidden="true">{expanded ? '▾' : '▸'}</span>
          </button>
        </td>
        <td className={cellClass}>—</td>
        <td className={cellClass}>—</td>
        <td className={cellClass}>—</td>
      </tr>
      {expanded && <AnnotationRows columns={columns} data={data} />}
    </>
  )
}

export function StableTable({
  columns, data, sharedCoordinate, columnFilters, onColumnFilter, onExactMatchToggle, exactMatchModes,
}: StableTableProps) {
  return (
    <div className="rounded-md border">
      <table className="w-full table-auto">
        <thead className="bg-gray-100">
          <tr>
            {columns.map(({ id, header }) => (
              <th key={id} className="sticky top-0 z-10 bg-gray-100 px-4 py-2 whitespace-nowrap">
                <div className="text-left">{header}</div>
                <div className="mt-2 relative">
                  <input
                    type="text"
                    value={columnFilters[id] ?? ''}
                    onChange={e => onColumnFilter(id, e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') onExactMatchToggle(id, !exactMatchModes[id])
                    }}
                    className="w-full px-2 py-1 pr-8 border rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent select-text"
                    placeholder="Filter..."
                    aria-label={`Filter ${header}`}
                  />
                  <button
                    type="button"
                    onClick={() => onExactMatchToggle(id, !exactMatchModes[id])}
                    className={`absolute right-1 top-1/2 -translate-y-1/2 w-6 h-6 rounded text-sm ${
                      exactMatchModes[id] ? 'bg-blue-500 text-white shadow-md' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
                    title={exactMatchModes[id] ? 'Exact Match Mode' : 'Fuzzy Match Mode'}
                    aria-label={`Switch ${header} to ${exactMatchModes[id] ? 'fuzzy' : 'exact'} match`}
                  >
                    {exactMatchModes[id] ? '=' : '≈'}
                  </button>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="select-text">
          {data.length === 0 ? (
            <tr><td colSpan={columns.length} className="text-center text-gray-500 py-4">No data found</td></tr>
          ) : sharedCoordinate ? (
            <SharedRows key={`${sharedCoordinate.chrom}:${sharedCoordinate.pos}`} columns={columns} data={data} coordinate={sharedCoordinate} />
          ) : (
            <AnnotationRows columns={columns} data={data} />
          )}
        </tbody>
      </table>
    </div>
  )
}
