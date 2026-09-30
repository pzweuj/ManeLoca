'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { DataTable } from '../components/DataTable/Table'
import { loadBedData } from '../lib/data'
import { VersionSwitch } from '../components/VersionSwitch'
import { BedData } from '../lib/types'
import { CoordinateSearch } from '../components/CoordinateSearch'
import { FaGithub } from 'react-icons/fa'
import { ExportButton } from '../components/ExportButton'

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
  const [allData, setAllData] = useState<BedData[]>([])
  const [filteredData, setFilteredData] = useState<BedData[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>({})
  const [exactMatchModes, setExactMatchModes] = useState<Record<string, boolean>>({})
  const [searchResult, setSearchResult] = useState<BedData[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const pageSize = 20

  // 从URL参数计算版本，无效时返回 null
  const version = useMemo(() => {
    const versionParam = params?.version as string
    if (versionParam === 'grch37') return 'GRCh37' as const
    if (versionParam === 'grch38') return 'GRCh38' as const
    return null
  }, [params?.version])

  // 无效版本时重定向（在 useEffect 中处理，避免渲染副作用）
  useEffect(() => {
    if (version === null) {
      router.replace('/grch37')
    }
  }, [version, router])

  // 处理版本切换
  const handleVersionChange = (newVersion: 'GRCh37' | 'GRCh38') => {
    const route = newVersion === 'GRCh37' ? '/grch37' : '/grch38'
    router.push(route)
  }

  // 加载数据的useEffect - 只在版本变化时触发
  useEffect(() => {
    if (!version) return

    const abortController = new AbortController()
    let isMounted = true

    const loadData = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const data = await loadBedData(version)
        if (!isMounted) return
        setAllData(data)
        setSearchResult([])
        setColumnFilters({})
        setExactMatchModes({})
        setCurrentPage(1)
      } catch (err) {
        if (!isMounted) return
        console.error('Failed to load data:', err)
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }
    loadData()

    return () => {
      isMounted = false
      abortController.abort()
    }
  }, [version])

  // 处理数据筛选的useEffect
  useEffect(() => {
    if (isLoading) return

    let filtered = allData

    // 应用列筛选
    Object.entries(columnFilters).forEach(([columnId, value]) => {
      if (value) {
        const isExactMatch = exactMatchModes[columnId] || false
        filtered = filtered.filter(item => {
          const itemValue = String(item[columnId as keyof BedData])
          const filterValue = value

          if (isExactMatch) {
            return itemValue.toLowerCase() === filterValue.toLowerCase()
          } else {
            return itemValue.toLowerCase().includes(filterValue.toLowerCase())
          }
        })
      }
    })

    // 如果存在坐标搜索结果，则应用坐标搜索
    if (searchResult.length > 0) {
      filtered = filtered.filter(item =>
        searchResult.some(result =>
          result.chrom === item.chrom &&
          result.start === item.start &&
          result.end === item.end
        )
      )
    }

    setFilteredData(filtered)

    // 重新计算总页数并调整当前页
    const totalPages = Math.ceil(filtered.length / pageSize)
    setCurrentPage(prev => {
      if (prev > totalPages && totalPages > 0) return totalPages
      if (filtered.length === 0) return 1
      return prev
    })
  }, [allData, columnFilters, exactMatchModes, searchResult, isLoading])

  const handleColumnFilter = useCallback((columnId: string, value: string) => {
    setColumnFilters(prev => ({
      ...prev,
      [columnId]: value
    }))
    setCurrentPage(1)
  }, [])

  const handleExactMatchToggle = useCallback((columnId: string, isExact: boolean) => {
    setExactMatchModes(prev => ({
      ...prev,
      [columnId]: isExact
    }))
    setCurrentPage(1)
  }, [])

  const handleCoordinateSearch = useCallback((chrom: string, pos: number, resetPage: boolean) => {
    if (chrom && pos > 0) {
      const result = allData
        .filter(item => item.chrom === chrom && item.start <= pos && item.end >= pos)
        .sort((a, b) => Math.abs(pos - a.start) - Math.abs(pos - b.start))
        .slice(0, 1)

      setSearchResult(result)
      if (resetPage) {
        setCurrentPage(1)
      }
    } else {
      setSearchResult([])
    }
  }, [allData])

  const totalPages = Math.ceil(filteredData.length / pageSize)
  const paginatedData = filteredData.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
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
                onColumnFilter={handleColumnFilter}
                onExactMatchToggle={handleExactMatchToggle}
                exactMatchModes={exactMatchModes}
              />
              {paginatedData.length === 0 && (
                <div className="text-center text-gray-500 py-4">No data found</div>
               )}
            </div>
          </div>
        </div>
      </div>

      {/* 分页组件 */}
      <div className="mt-4">
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>
    </main>
  )
}
