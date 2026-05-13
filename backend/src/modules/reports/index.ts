import { Elysia, t } from 'elysia'
import { FilterQuery } from './model'
import { ReportService } from './service'

export const reports = new Elysia({ prefix: '/api' })
  .get('/reports', () => ReportService.listFiles())
  .get('/rows', ({ query }) => ReportService.filteredRows(query), {
    query: FilterQuery
  })
  .get(
    '/analytics/top-frequent',
    ({ query }) => ReportService.topFrequent(query, query.limit ?? 10),
    { query: FilterQuery }
  )
  .get(
    '/analytics/most-expensive',
    ({ query }) => ReportService.mostExpensive(query, query.limit ?? 10),
    { query: FilterQuery }
  )
  .get('/analytics/summary', ({ query }) => ReportService.summary(query), {
    query: FilterQuery
  })
  .get('/analytics/by-origin', ({ query }) => ReportService.byOrigin(query), {
    query: FilterQuery
  })
