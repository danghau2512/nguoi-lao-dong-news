export function sendJson(status: number, data: object) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

export async function readBody(request: Request, limit: number) {
  const chunks: Buffer[] = []
  let size = 0
  const reader = request.body?.getReader()
  if (reader) {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) {
        await reader.cancel()
        return null
      }
      chunks.push(Buffer.from(value))
    }
  }
  return Buffer.concat(chunks)
}
