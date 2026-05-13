# Report Analyzer

A small web app for browsing and analyzing fruit-inventory CSV reports. Drop CSVs into `report/`, pick which ones to include, filter by date, and explore the data in an AG Grid alongside summary cards and Top-10 lists.

## Stack

- **Runtime:** [Bun](https://bun.com) (workspaces monorepo)
- **Backend:** [ElysiaJS](https://elysiajs.com) + [papaparse](https://www.papaparse.com) — parses CSVs and exposes analytics endpoints
- **Frontend:** Vite + React 19 (React Compiler) + [AG Grid Community](https://www.ag-grid.com)

## Prerequisites

- Bun ≥ 1.3 ([install](https://bun.com/docs/installation))

## Setup

```bash
bun install
```

Run this once at the repo root. It installs both workspaces into a single hoisted `node_modules`.

## Run

Open two terminals from the repo root:

```bash
# terminal 1 — backend on http://localhost:3000
bun --filter backend dev

# terminal 2 — frontend on http://localhost:5173
bun --filter frontend dev
```

Open the frontend URL in your browser. The frontend proxies `/api/*` to the backend, so CORS is not needed.

## Adding more reports

Drop additional `*.csv` files into `report/`. They must share this header:

```
Fruit,Quantity,Price,Color,Origin,ImportDate,ExpiredDate
```

The backend re-reads the directory automatically (30-second cache). Override the location by setting `REPORT_DIR` before starting the backend:

```bash
REPORT_DIR=/path/to/csvs bun --filter backend dev
```

## API

All endpoints accept the same query params: `files` (comma-separated names), `dateFrom`, `dateTo`, `dateField` (`ImportDate` | `ExpiredDate`), `limit`.

| Method | Path | Returns |
| --- | --- | --- |
| `GET` | `/api/reports` | Available CSV files and row counts |
| `GET` | `/api/rows` | Filtered rows |
| `GET` | `/api/analytics/summary` | Totals + averages |
| `GET` | `/api/analytics/top-frequent` | Top fruits by occurrence |
| `GET` | `/api/analytics/most-expensive` | Top rows by price |
| `GET` | `/api/analytics/by-origin` | Breakdown by origin |

## Features

- Select all / a subset of CSV files
- Filter by import or expiry date range
- Summary cards: rows, total quantity, total value, average price, unique fruits/origins/colors
- Top 10 most frequent fruits
- Top 10 most expensive entries
- Breakdown by origin
- Sortable / filterable / paginated AG Grid of the filtered rows
