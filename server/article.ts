import type { IncomingMessage, ServerResponse } from 'node:http'

export async function serveArticle(req: IncomingMessage, res: ServerResponse, popular = false) {
  const requestUrl = new URL(req.url ?? '/', 'http://localhost')
  const sendError = (status: number, message: string) => {
    res.statusCode = status

    res.setHeader(
      'Content-Type',
      'application/json; charset=utf-8'
    )

    res.end(JSON.stringify({ message }))
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    sendError(405, 'Endpoint chỉ hỗ trợ GET')
    return
  }

  let sourceUrl: URL

  try {
    sourceUrl = popular
      ? new URL('https://laodong.vn/doc-nhieu')
      : new URL(requestUrl.searchParams.get('url') ?? '')
  } catch {
    sendError(
      400,
      'Thiếu URL bài viết hoặc URL không hợp lệ'
    )
    return
  }

  if (
    sourceUrl.origin !== 'https://laodong.vn' ||
    sourceUrl.username ||
    sourceUrl.password ||
    (!popular && !sourceUrl.pathname.endsWith('.ldo'))
  ) {
    sendError(
      400,
      'Chỉ hỗ trợ URL bài viết HTTPS thuộc laodong.vn'
    )
    return
  }

  sourceUrl.hash = ''

  try {
    const headers: Record<string, string> = {
      Accept: 'text/html'
    }

    let response = await fetch(sourceUrl, {
      headers,
      redirect: 'error',
      signal: AbortSignal.timeout(15000)
    })

    let html = await response.text()

    const cookie = html.match(
      /document\.cookie\s*=\s*["'](D1N=[a-f0-9]+)["']/i
    )?.[1]

    if (cookie) {
      headers.Cookie = cookie

      response = await fetch(sourceUrl, {
        headers,
        redirect: 'error',
        signal: AbortSignal.timeout(15000)
      })

      html = await response.text()
    }

    if (!response.ok) {
      throw new Error(
        `Nguồn trả về HTTP ${response.status}`
      )
    }

    if (/document\.cookie\s*=\s*["']D1N=/i.test(html)) {
      sendError(503, 'Lao Động yêu cầu xác minh cookie để xem nội dung.')
      return
    }

    if (
      !response.headers.get('content-type')
        ?.includes('text/html')
    ) {
      throw new Error('Nguồn không trả về HTML')
    }

    if (!html.trim()) {
      throw new Error('Nội dung HTML rỗng')
    }

    res.statusCode = 200

    res.setHeader(
      'Content-Type',
      'text/html; charset=utf-8'
    )

    res.setHeader(
      'Content-Security-Policy',
      "sandbox; default-src 'none'"
    )

    res.end(html)
  } catch (error) {
    console.error('Lỗi lấy bài Lao Động:', error)

    if (
      error instanceof Error &&
      error.name === 'TimeoutError'
    ) {
      sendError(
        504,
        'Hết thời gian chờ lấy bài viết'
      )
      return
    }

    const message = error instanceof Error
      ? error.message
      : 'Không lấy được bài viết'

    sendError(502, message)
  }

}
