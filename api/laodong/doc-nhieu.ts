import type { IncomingMessage, ServerResponse } from 'node:http'
import { serveArticle } from '../../server/article.ts'

export default function handler(req: IncomingMessage, res: ServerResponse) {
  return serveArticle(req, res, true)
}
