import path from 'node:path'
import fs from 'node:fs/promises'
import Papa from 'papaparse'
import type { FilterQuery, Row } from './model'

const REPORT_DIR =
  process.env.REPORT_DIR ??
  path.resolve(import.meta.dir, '../../../../report')

const CACHE_TTL_MS = 30_000

type Cache = { rows: Row[]; byFile: Record<string, Row[]> }

let cache: Cache | null = null
let cacheLoadedAt = 0

async function loadAll(): Promise<Cache> {
  const entries = await fs.readdir(REPORT_DIR)
  const csvFiles = entries.filter((f) => f.toLowerCase().endsWith('.csv')).sort()

  const byFile: Record<string, Row[]> = {}
  const rows: Row[] = []

  for (const file of csvFiles) {
    const content = await fs.readFile(path.join(REPORT_DIR, file), 'utf8')
    const parsed = Papa.parse<Record<string, string>>(content, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim()
    })
    const fileRows: Row[] = parsed.data.map((r) => ({
      Fruit: r.Fruit ?? '',
      Quantity: Number(r.Quantity ?? 0),
      Price: Number(r.Price ?? 0),
      Color: r.Color ?? '',
      Origin: r.Origin ?? '',
      ImportDate: r.ImportDate ?? '',
      ExpiredDate: r.ExpiredDate ?? '',
      _source: file
    }))
    byFile[file] = fileRows
    rows.push(...fileRows)
  }

  return { rows, byFile }
}

async function getCache(): Promise<Cache> {
  if (!cache || Date.now() - cacheLoadedAt > CACHE_TTL_MS) {
    cache = await loadAll()
    cacheLoadedAt = Date.now()
  }
  return cache
}

function applyFilters(rows: Row[], q: FilterQuery): Row[] {
  const selected = q.files
    ?.split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  let out = selected?.length ? rows.filter((r) => selected.includes(r._source)) : rows

  if (q.dateFrom || q.dateTo) {
    const field = q.dateField ?? 'ImportDate'
    out = out.filter((r) => {
      const v = r[field]
      if (!v) return false
      if (q.dateFrom && v < q.dateFrom) return false
      if (q.dateTo && v > q.dateTo) return false
      return true
    })
  }

  return out
}

export const ReportService = {
  reportDir: REPORT_DIR,

  async listFiles() {
    const c = await getCache()
    return Object.entries(c.byFile).map(([name, fileRows]) => ({
      name,
      rows: fileRows.length
    }))
  },

  async filteredRows(q: FilterQuery): Promise<Row[]> {
    const c = await getCache()
    return applyFilters(c.rows, q)
  },

  async topFrequent(q: FilterQuery, limit = 10) {
    const rows = await this.filteredRows(q)
    const map = new Map<string, { count: number; totalQuantity: number }>()
    for (const r of rows) {
      const prev = map.get(r.Fruit) ?? { count: 0, totalQuantity: 0 }
      prev.count += 1
      prev.totalQuantity += r.Quantity
      map.set(r.Fruit, prev)
    }
    return [...map.entries()]
      .map(([fruit, v]) => ({ fruit, ...v }))
      .sort((a, b) => b.count - a.count || b.totalQuantity - a.totalQuantity)
      .slice(0, limit)
  },

  async mostExpensive(q: FilterQuery, limit = 10) {
    const rows = await this.filteredRows(q)
    return [...rows]
      .sort((a, b) => b.Price - a.Price)
      .slice(0, limit)
      .map((r) => ({
        fruit: r.Fruit,
        price: r.Price,
        origin: r.Origin,
        source: r._source
      }))
  },

  async summary(q: FilterQuery) {
    const rows = await this.filteredRows(q)
    if (!rows.length) {
      return {
        rowCount: 0,
        totalQuantity: 0,
        totalValue: 0,
        avgPrice: 0,
        uniqueFruits: 0,
        uniqueOrigins: 0,
        uniqueColors: 0
      }
    }
    const totalQuantity = rows.reduce((s, r) => s + r.Quantity, 0)
    const totalValue = rows.reduce((s, r) => s + r.Quantity * r.Price, 0)
    const totalPrice = rows.reduce((s, r) => s + r.Price, 0)
    return {
      rowCount: rows.length,
      totalQuantity,
      totalValue: Math.round(totalValue * 100) / 100,
      avgPrice: Math.round((totalPrice / rows.length) * 100) / 100,
      uniqueFruits: new Set(rows.map((r) => r.Fruit)).size,
      uniqueOrigins: new Set(rows.map((r) => r.Origin)).size,
      uniqueColors: new Set(rows.map((r) => r.Color)).size
    }
  },

  async byOrigin(q: FilterQuery) {
    const rows = await this.filteredRows(q)
    const map = new Map<string, { count: number; totalQuantity: number; totalValue: number }>()
    for (const r of rows) {
      const prev = map.get(r.Origin) ?? { count: 0, totalQuantity: 0, totalValue: 0 }
      prev.count += 1
      prev.totalQuantity += r.Quantity
      prev.totalValue += r.Quantity * r.Price
      map.set(r.Origin, prev)
    }
    return [...map.entries()]
      .map(([origin, v]) => ({
        origin,
        count: v.count,
        totalQuantity: v.totalQuantity,
        totalValue: Math.round(v.totalValue * 100) / 100
      }))
      .sort((a, b) => b.totalQuantity - a.totalQuantity)
  }
}
