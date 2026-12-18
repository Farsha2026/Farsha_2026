import type { Config } from '@netlify/functions'
import app from '../../api/boot'

export default async (req: Request) => app.fetch(req)

export const config: Config = {
  path: ['/api/*', '/product/*', '/he/product/*', '/ar/product/*'],
}
