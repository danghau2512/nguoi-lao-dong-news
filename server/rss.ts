export async function readRss(slug: string) {
  const sourceUrl = `https://laodong.vn/rss/${slug}.rss`

  const headers: Record<string, string> = {
    Accept: 'application/rss+xml, application/xml, text/xml'
  }

  let response = await fetch(sourceUrl, {
    headers,
    signal: AbortSignal.timeout(15000)
  })

  let xml = await response.text()

  if (!/<rss(?:\s|>)/i.test(xml)) {
    const cookie = xml.match(
      /document\.cookie\s*=\s*["'](D1N=[a-f0-9]+)["']/i
    )?.[1]

    if (!cookie) {
      throw new Error(
        'Nguồn không trả về RSS hoặc mẫu cookie D1N đã thay đổi'
      )
    }

    headers.Cookie = cookie

    response = await fetch(sourceUrl, {
      headers,
      signal: AbortSignal.timeout(15000)
    })

    xml = await response.text()
  }

  if (!response.ok) {
    throw new Error(
      `Nguồn trả về HTTP ${response.status}`
    )
  }

  if (!/<rss(?:\s|>)/i.test(xml)) {
    throw new Error(
      'Nguồn vẫn chưa trả về RSS sau khi gửi cookie'
    )
  }

  return xml
}
