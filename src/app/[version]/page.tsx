'use client'

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { FaGithub } from 'react-icons/fa'
import { DataTable } from '../components/DataTable/Table'
import { VersionSwitch } from '../components/VersionSwitch'
import { CoordinateSearch } from '../components/CoordinateSearch'
import { ExportButton } from '../components/ExportButton'
import { findCoordinateMatches, loadBedData } from '../lib/data'
import type { BedDataset } from '../lib/data'
import type { BedData, Coordinate } from '../lib/types'

function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}) {
  const [jumpPage, setJumpPage] = useState('')

  const handleJump = () => {
    const page = parseInt(jumpPage, 10)
    if (page >= 1 && page <= totalPages) {
      onPageChange(page)
    }
  }

  const getPageNumbers = () => {
    const pages = []
    const start = Math.max(1, currentPage - 2)
    const end = Math.min(totalPages, currentPage + 2)

    if (start > 1) {
      pages.push(1)
      if (start > 2) {
        pages.push('...')
      }
    }

    for (let i = start; i <= end; i++) {
      pages.push(i)
    }

    if (end < totalPages) {
      if (end < totalPages - 1) {
        pages.push('...')
      }
      pages.push(totalPages)
    }

    return pages
  }

  return (
    <div className="flex items-center justify-center mt-4 space-x-2">
      <button
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
        aria-label="Previous page"
        className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 disabled:opacity-50"
      >
        &lt;
      </button>

      {getPageNumbers().map((page, index) => (
        <button
          key={index}
          onClick={() => typeof page === 'number' && onPageChange(page)}
          disabled={page === '...'}
          aria-label={typeof page === 'number' ? `Page ${page}` : undefined}
          aria-current={currentPage === page ? 'page' : undefined}
          className={`px-3 py-1 rounded ${
            currentPage === page
              ? 'bg-blue-500 text-white'
              : 'bg-gray-200 hover:bg-gray-300'
          }`}
        >
          {page}
        </button>
      ))}

      <button
        onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage === totalPages}
        aria-label="Next page"
        className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 disabled:opacity-50"
      >
        &gt;
      </button>

      <div className="ml-4 flex items-center space-x-2">
        <input
          type="number"
          min="1"
          max={totalPages}
          value={jumpPage}
          onChange={e => setJumpPage(e.target.value)}
          className="w-20 px-2 py-1 border rounded"
          placeholder="Page"
          aria-label="Jump to page"
        />
        <button
          onClick={handleJump}
          className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300"
        >
          Go
        </button>
      </div>
    </div>
  )
}

export default function VersionPage() {
  const params = useParams()
  const router = useRouter()
  const version = params?.version === 'grch37' ? 'GRCh37' : params?.version === 'grch38' ? 'GRCh38' : null
  const [dataset, setDataset] = useState<BedDataset | null>(null)
  const [requestedPage, setCurrentPage] = useState(1)
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>({})
  const [exactMatchModes, setExactMatchModes] = useState<Record<string, boolean>>({})
  const [coordinate, setCoordinate] = useState<Coordinate | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const pageSize = 20
  const deferredFilters = useDeferredValue(columnFilters)

  useEffect(() => {
    if (!version) {
      router.replace('/grch37')
      return
    }

    let active = true
    setIsLoading(true)
    setError(null)
    setCoordinate(null)
    setColumnFilters({})
    setExactMatchModes({})
    setCurrentPage(1)

    loadBedData(version).then(data => {
      if (active) setDataset(data)
    }).catch(error => {
      if (active) setError(error instanceof Error ? error.message : 'Failed to load data')
    }).finally(() => {
      if (active) setIsLoading(false)
    })

    return () => { active = false }
  }, [version, router])

  const coordinateMatches = useMemo(
    () => dataset && coordinate ? findCoordinateMatches(dataset, coordinate) : null,
    [dataset, coordinate]
  )
  const filteredData = useMemo(() => {
    const rows = coordinateMatches ?? dataset?.rows ?? []
    const filters = Object.entries(deferredFilters)
      .filter(([, value]) => value !== '')
      .map(([column, value]) => ({
        key: column as keyof BedData,
        value: value.toLowerCase(),
        exact: exactMatchModes[column],
      }))
    if (filters.length === 0) return rows
    return rows.filter(row => filters.every(({ key, value, exact }) => {
      const cell = String(row[key]).toLowerCase()
      return exact ? cell === value : cell.includes(value)
    }))
  }, [dataset, coordinateMatches, deferredFilters, exactMatchModes])

  const handleVersionChange = (version: 'GRCh37' | 'GRCh38') => {
    router.push(version === 'GRCh37' ? '/grch37' : '/grch38')
  }

  const handleColumnFilter = useCallback((columnId: string, value: string) => {
    setColumnFilters(previous => ({ ...previous, [columnId]: value }))
    setCurrentPage(1)
  }, [])

  const handleExactMatchToggle = useCallback((columnId: string, isExact: boolean) => {
    setExactMatchModes(previous => ({ ...previous, [columnId]: isExact }))
    setCurrentPage(1)
  }, [])

  const handleCoordinateSearch = useCallback((value: Coordinate | null) => {
    setCoordinate(value)
    setCurrentPage(1)
  }, [])

  const totalPages = Math.ceil(filteredData.length / pageSize)
  const currentPage = Math.min(requestedPage, Math.max(totalPages, 1))
  const paginatedData = coordinate ? filteredData : filteredData.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  )

  // 无效版本时显示 loading（等待重定向）
  if (!version) {
    return (
      <main className="container mx-auto p-4 h-screen flex flex-col items-center justify-center">
        <div className="text-lg">Redirecting...</div>
      </main>
    )
  }

  // 错误状态
  if (error) {
    return (
      <main className="container mx-auto p-4 h-screen flex flex-col items-center justify-center">
        <div className="text-center">
          <div className="text-lg text-red-600 mb-4">{error}</div>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </main>
    )
  }

  if (isLoading) {
    return (
      <main className="container mx-auto p-4 h-screen flex flex-col items-center justify-center">
        <div className="text-lg">Loading {version} data...</div>
      </main>
    )
  }

  return (
    <main className="container mx-auto p-4 h-screen flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">ManeLoca</h1>
        <div className="flex items-center gap-4">
          <a
            href="https://github.com/pzweuj/ManeLoca"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-600 hover:text-gray-900 transition-colors"
          >
            <FaGithub className="w-6 h-6" />
          </a>
          <VersionSwitch
            version={version}
            onVersionChange={handleVersionChange}
          />
        </div>
      </div>

      <div className="flex items-center gap-4 mb-4">
        <div className="flex-1">
          <div className="flex justify-between items-center gap-4">
            <div className="flex-1">
              <CoordinateSearch
                onSearch={handleCoordinateSearch}
                className="h-[42px]"
              />
            </div>
            <div className="flex-shrink-0">
              <ExportButton
                data={filteredData}
                version={version}
                className="h-[42px]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 优化后的表格容器 */}
      <div className="min-h-0 flex-1 overflow-hidden">
        <div className="flex h-full min-h-0 flex-col">
          <div className="min-h-0 flex-1 overflow-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
            <div className="min-w-[800px]">
              <DataTable
                data={paginatedData}
                sharedCoordinate={coordinate && filteredData.length > 1 ? coordinate : undefined}
                columnFilters={columnFilters}
                onColumnFilter={handleColumnFilter}
                onExactMatchToggle={handleExactMatchToggle}
                exactMatchModes={exactMatchModes}
              />
            </div>
          </div>
        </div>
      </div>

      {!coordinate && totalPages > 1 && (
        <div className="mt-4">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      )}
    </main>
  )
}
