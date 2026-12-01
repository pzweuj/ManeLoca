'use client'

import { useState, useEffect } from 'react'
import type { Coordinate } from '../lib/types'

interface CoordinateSearchProps {
  onSearch: (coordinate: Coordinate | null) => void
  className?: string
}

export function CoordinateSearch({ onSearch, className }: CoordinateSearchProps) {
  const [inputValue, setInputValue] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      const match = /^(?:chr)?([1-9][0-9]*|X|Y):([1-9][0-9]*)$/i.exec(inputValue.trim())
      const pos = Number(match?.[2])
      onSearch(match && Number.isSafeInteger(pos) ? { chrom: 'chr' + match[1].toUpperCase(), pos } : null)
    }, 200)
    return () => clearTimeout(timer)
  }, [inputValue, onSearch])

  return (
    <div className={`flex items-center ${className}`}>
      <div className="relative w-full">
        <input
          type="text"
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          aria-label="Genomic coordinate"
          placeholder="Input location (Example: chr7:55242465)"
          className="w-full px-4 py-2 pr-10 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {inputValue && (
          <button
            onClick={() => setInputValue('')}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200"
            title="Clear input"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
