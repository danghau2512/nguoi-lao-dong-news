type Counter = (id: string) => Promise<number>

export async function countArticleView(request: Request, increment: Counter) {
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } })
    const id = new URL(request.url).searchParams.get('id') ?? ''
    if (!/^\d{1,16}$/.test(id)) return new Response(null, { status: 400 })
    try {
        const views = await increment(id)
        return Response.json({ views }, { headers: { 'Cache-Control': 'no-store' } })
    } catch {
        return new Response(null, { status: 503 })
    }
}

export async function incrementRedisView(id: string, url?: string, token?: string): Promise<number> {
    if (!url || !token) throw new Error('Missing Redis configuration')
    const response = await fetch(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(['INCR', 'laodong:views:' + id]),
        signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) throw new Error('Counter unavailable')
    const { result } = await response.json()
    if (!Number.isSafeInteger(result) || result < 1) throw new Error('Invalid view count')
    return result
}
