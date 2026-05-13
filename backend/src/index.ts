import { Elysia } from 'elysia'
import { reports } from './modules/reports'

const app = new Elysia()
  .use(reports)
  .get('/', () => ({ ok: true, service: 'report-analyzer' }))
  .listen(3000)

console.log(
  `🦊 Elysia is running at http://${app.server?.hostname}:${app.server?.port}`
)
