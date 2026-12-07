import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'

export async function serveRequest(
  req: IncomingMessage,
  res: ServerResponse,
  handle: (request: Request) => Promise<Response>
) {
  const init: RequestInit & { duplex: 'half' } = {
    method: req.method,
    headers: { 'Content-Type': req.headers['content-type'] ?? '' },
    duplex: 'half'
  }
  if (req.method === 'POST') init.body = Readable.toWeb(req) as RequestInit['body']
  const response = await handle(new Request(new URL(req.url ?? '/', 'http://localhost'), init))
  res.writeHead(response.status, Object.fromEntries(response.headers))
  res.end(Buffer.from(await response.arrayBuffer()))
}
