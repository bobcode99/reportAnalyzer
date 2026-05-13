import { useEffect, useMemo, useState } from 'react'
import { AgGridReact } from 'ag-grid-react'
import {
  ModuleRegistry,
  AllCommunityModule,
  themeQuartz
} from 'ag-grid-community'
import './App.css'

ModuleRegistry.registerModules([AllCommunityModule])

const COLUMN_DEFS = [
  { field: '_source', headerName: 'Source', width: 130, pinned: 'left' },
  { field: 'Fruit', width: 130 },
  { field: 'Quantity', width: 110, type: 'numericColumn', filter: 'agNumberColumnFilter' },
  {
    field: 'Price',
    width: 110,
    type: 'numericColumn',
    filter: 'agNumberColumnFilter',
    valueFormatter: (p) => (p.value == null ? '' : `$${p.value.toFixed(2)}`)
  },
  { field: 'Color', width: 110 },
  { field: 'Origin', width: 140 },
  { field: 'ImportDate', width: 130 },
  { field: 'ExpiredDate', width: 130 }
]

const DEFAULT_COL_DEF = {
  sortable: true,
  filter: true,
  resizable: true,
  floatingFilter: true
}

const fmtMoney = (n) =>
  `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function buildQuery({ selectedFiles, allFiles, dateFrom, dateTo, dateField }) {
  const params = new URLSearchParams()
  if (selectedFiles.length && selectedFiles.length !== allFiles.length) {
    params.set('files', selectedFiles.join(','))
  }
  if (dateFrom) params.set('dateFrom', dateFrom)
  if (dateTo) params.set('dateTo', dateTo)
  if (dateField) params.set('dateField', dateField)
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

export default function App() {
  const [files, setFiles] = useState([])
  const [selected, setSelected] = useState([])
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [dateField, setDateField] = useState('ImportDate')

  const [rows, setRows] = useState([])
  const [summary, setSummary] = useState(null)
  const [topFrequent, setTopFrequent] = useState([])
  const [mostExpensive, setMostExpensive] = useState([])
  const [byOrigin, setByOrigin] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch('/api/reports')
      .then((r) => r.json())
      .then((data) => {
        setFiles(data)
        setSelected(data.map((f) => f.name))
      })
      .catch((e) => setError(String(e)))
  }, [])

  const query = useMemo(
    () =>
      buildQuery({
        selectedFiles: selected,
        allFiles: files.map((f) => f.name),
        dateFrom,
        dateTo,
        dateField
      }),
    [selected, files, dateFrom, dateTo, dateField]
  )

  useEffect(() => {
    if (!files.length) return
    let cancelled = false
    setLoading(true)
    setError(null)
    Promise.all([
      fetch(`/api/rows${query}`).then((r) => r.json()),
      fetch(`/api/analytics/summary${query}`).then((r) => r.json()),
      fetch(
        `/api/analytics/top-frequent${query}${query ? '&' : '?'}limit=10`
      ).then((r) => r.json()),
      fetch(
        `/api/analytics/most-expensive${query}${query ? '&' : '?'}limit=10`
      ).then((r) => r.json()),
      fetch(`/api/analytics/by-origin${query}`).then((r) => r.json())
    ])
      .then(([rowsData, summaryData, topData, expensiveData, originData]) => {
        if (cancelled) return
        setRows(rowsData)
        setSummary(summaryData)
        setTopFrequent(topData)
        setMostExpensive(expensiveData)
        setByOrigin(originData)
      })
      .catch((e) => !cancelled && setError(String(e)))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [query, files.length])

  const toggle = (name) =>
    setSelected((s) =>
      s.includes(name) ? s.filter((n) => n !== name) : [...s, name]
    )

  const selectAll = () => setSelected(files.map((f) => f.name))
  const clearAll = () => setSelected([])

  return (
    <div className="app">
      <header className="header">
        <h1>Report Analyzer</h1>
        <p className="muted">Fruit inventory analysis across CSV reports</p>
      </header>

      <section className="filters">
        <div className="filter-group">
          <label className="filter-label">Reports</label>
          <div className="files">
            {files.map((f) => (
              <label key={f.name} className="file-pill">
                <input
                  type="checkbox"
                  checked={selected.includes(f.name)}
                  onChange={() => toggle(f.name)}
                />
                <span>{f.name}</span>
                <span className="badge">{f.rows}</span>
              </label>
            ))}
            <button type="button" className="link" onClick={selectAll}>
              Select all
            </button>
            <button type="button" className="link" onClick={clearAll}>
              Clear
            </button>
          </div>
        </div>

        <div className="filter-group">
          <label className="filter-label">Date filter</label>
          <div className="dates">
            <select
              value={dateField}
              onChange={(e) => setDateField(e.target.value)}
            >
              <option value="ImportDate">Import Date</option>
              <option value="ExpiredDate">Expired Date</option>
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <span className="muted">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
            <button
              type="button"
              className="link"
              onClick={() => {
                setDateFrom('')
                setDateTo('')
              }}
            >
              Reset
            </button>
          </div>
        </div>
      </section>

      {error && <div className="error">{error}</div>}

      {summary && (
        <section className="cards">
          <Card label="Rows" value={summary.rowCount.toLocaleString()} />
          <Card
            label="Total Quantity"
            value={summary.totalQuantity.toLocaleString()}
          />
          <Card label="Total Value" value={fmtMoney(summary.totalValue)} />
          <Card label="Avg Price" value={fmtMoney(summary.avgPrice)} />
          <Card label="Unique Fruits" value={summary.uniqueFruits} />
          <Card label="Unique Origins" value={summary.uniqueOrigins} />
          <Card label="Unique Colors" value={summary.uniqueColors} />
        </section>
      )}

      <section className="panels">
        <Panel title="Top 10 Most Frequent Fruits">
          <ol className="rank">
            {topFrequent.map((t) => (
              <li key={t.fruit}>
                <span className="rank-name">{t.fruit}</span>
                <span className="rank-meta">
                  {t.count}× · qty {t.totalQuantity.toLocaleString()}
                </span>
              </li>
            ))}
            {!topFrequent.length && <li className="muted">No data</li>}
          </ol>
        </Panel>

        <Panel title="Top 10 Most Expensive">
          <ol className="rank">
            {mostExpensive.map((t, i) => (
              <li key={`${t.fruit}-${t.source}-${i}`}>
                <span className="rank-name">{t.fruit}</span>
                <span className="rank-meta">
                  {fmtMoney(t.price)} · {t.origin}{' '}
                  <span className="muted">({t.source})</span>
                </span>
              </li>
            ))}
            {!mostExpensive.length && <li className="muted">No data</li>}
          </ol>
        </Panel>

        <Panel title="By Origin">
          <table className="table">
            <thead>
              <tr>
                <th>Origin</th>
                <th>Rows</th>
                <th>Qty</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {byOrigin.map((o) => (
                <tr key={o.origin}>
                  <td>{o.origin}</td>
                  <td>{o.count}</td>
                  <td>{o.totalQuantity.toLocaleString()}</td>
                  <td>{fmtMoney(o.totalValue)}</td>
                </tr>
              ))}
              {!byOrigin.length && (
                <tr>
                  <td colSpan={4} className="muted">
                    No data
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Panel>
      </section>

      <section className="grid-section">
        <div className="grid-header">
          <h2>Rows {loading && <span className="muted">· loading…</span>}</h2>
          <span className="muted">{rows.length} rows</span>
        </div>
        <div className="grid-wrap">
          <AgGridReact
            theme={themeQuartz}
            rowData={rows}
            columnDefs={COLUMN_DEFS}
            defaultColDef={DEFAULT_COL_DEF}
            pagination
            paginationPageSize={20}
            paginationPageSizeSelector={[10, 20, 50, 100]}
            animateRows
          />
        </div>
      </section>
    </div>
  )
}

function Card({ label, value }) {
  return (
    <div className="card">
      <div className="card-label">{label}</div>
      <div className="card-value">{value}</div>
    </div>
  )
}

function Panel({ title, children }) {
  return (
    <div className="panel">
      <h2 className="panel-title">{title}</h2>
      <div className="panel-body">{children}</div>
    </div>
  )
}
