import { t } from 'elysia'

export const Row = t.Object({
  Fruit: t.String(),
  Quantity: t.Number(),
  Price: t.Number(),
  Color: t.String(),
  Origin: t.String(),
  ImportDate: t.String(),
  ExpiredDate: t.String(),
  _source: t.String()
})

export const FilterQuery = t.Object({
  files: t.Optional(t.String()),
  dateFrom: t.Optional(t.String()),
  dateTo: t.Optional(t.String()),
  dateField: t.Optional(
    t.Union([t.Literal('ImportDate'), t.Literal('ExpiredDate')])
  ),
  limit: t.Optional(t.Numeric({ minimum: 1, maximum: 1000 }))
})

export type Row = typeof Row.static
export type FilterQuery = typeof FilterQuery.static
