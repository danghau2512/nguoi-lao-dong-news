import { readRss } from '../server/rss.ts'

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get('slug')

  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    return new Response('Chuyên mục không hợp lệ', { status: 400 })
  }

  try {
    const xml = await readRss(slug)

    return new Response(xml, {
      headers: { 'Content-Type': 'application/xml; charset=utf-8' }
    })
  } catch (error) {
    console.error('Lỗi lấy RSS:', error)
    return new Response('Không lấy được tin từ Lao Động', { status: 502 })
  }
}
