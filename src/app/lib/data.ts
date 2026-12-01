import type { BedData, Coordinate } from './types'

type Assembly = NonNullable<BedData['version']>
type ChromosomeRange = { start: number; end: number; maxEnds?: Uint32Array }

export interface BedDataset {
  rows: BedData[]
  chromosomes: Map<string, ChromosomeRange>
}

const datasets = new Map<Assembly, Promise<BedDataset>>()

export function loadBedData(version: Assembly): Promise<BedDataset> {
  const cached = datasets.get(version)
  if (cached) return cached

  const pending = fetch(`/data/${version}.bed`).then(async response => {
    if (!response.ok) {
      throw new Error(`Failed to load ${version} data: HTTP ${response.status}`)
    }

    const rows: BedData[] = []
    const chromosomes = new Map<string, ChromosomeRange>()
    let previousChrom = ''
    let range: ChromosomeRange | undefined
    for (const line of (await response.text()).split('\n')) {
      if (!line || line.startsWith('#')) continue
      const [chrom, start, end, location, symbol, refseq, ensembl, strand] = line.trimEnd().split('\t')
      if (chrom !== previousChrom) {
        range = { start: rows.length, end: rows.length }
        chromosomes.set(chrom, range)
        previousChrom = chrom
      }
      rows.push({ chrom, start: Number(start), end: Number(end), location, symbol, refseq, ensembl, strand, version })
      if (range) range.end = rows.length
    }
    return { rows, chromosomes }
  }).catch(error => {
    datasets.delete(version)
    throw error
  })

  datasets.set(version, pending)
  return pending
}

export function findCoordinateMatches({ rows, chromosomes }: BedDataset, { chrom, pos }: Coordinate) {
  const range = chromosomes.get(chrom)
  if (!range) return []

  if (!range.maxEnds) {
    range.maxEnds = new Uint32Array(range.end - range.start)
    let maxEnd = 0
    for (let i = range.start; i < range.end; i++) {
      maxEnd = Math.max(maxEnd, rows[i].end)
      range.maxEnds[i - range.start] = maxEnd
    }
  }

  let low = range.start
  let high = range.end
  while (low < high) {
    const mid = low + Math.floor((high - low) / 2)
    if (rows[mid].start <= pos) low = mid + 1
    else high = mid
  }

  const matches: BedData[] = []
  for (let i = low - 1; i >= range.start && range.maxEnds[i - range.start] >= pos; i--) {
    if (rows[i].end >= pos) matches.push(rows[i])
  }
  return matches.reverse()
}
