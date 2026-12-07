import { readBody, sendJson } from './http.ts'
import { ARTICLE_AUDIO_VOICES, DEFAULT_ARTICLE_AUDIO_VOICE } from '../src/constants/articleAudioVoices.ts'

const speeds = [0.8, 1, 1.2]

function sendError(status: number, message: string) {
    return sendJson(status, { message })
}

export async function handleViettelTtsRequest(
    req: Request,
    token?: string,
) {
    if (req.method !== 'POST') {
        return Response.json({ message: 'Hãy gửi yêu cầu bằng POST.' }, { status: 405, headers: { Allow: 'POST' } })
    }

    if (!token) {
        return sendError(503, 'Máy chủ chưa cấu hình VIETTEL_AI_TOKEN.')
    }

    let input: { text?: unknown; voice?: unknown; speed?: unknown }

    try {
        const body = await readBody(req, 16_000)
        if (!body) return sendError(413, 'Dữ liệu gửi lên quá lớn.')
        input = JSON.parse(body.toString('utf8')) ?? {}
    } catch {
        return sendError(400, 'Dữ liệu gửi lên phải là JSON.')
    }

    const { text, speed = 1 } = input
    const voice = input.voice ?? DEFAULT_ARTICLE_AUDIO_VOICE

    if (typeof text !== 'string' || !text.trim() || text.trim().length > 3000) {
        return sendError(400, 'Đoạn cần đọc phải có từ 1 đến 3.000 ký tự.')
    }

    if (!ARTICLE_AUDIO_VOICES.some(({ id }) => id === voice)) {
        return sendError(400, 'Giọng đọc không hợp lệ.')
    }

    if (typeof speed !== 'number' || !speeds.includes(speed)) {
        return sendError(400, 'Tốc độ đọc không hợp lệ.')
    }

    try {
        const audio = await fetch('https://viettelai.vn/tts/speech_synthesis', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                text: text.trim(),
                voice,
                speed,
                token,
                tts_return_option: 3,
                without_filter: false,
            }),
            signal: AbortSignal.timeout(30_000),
        })

        if (!audio.ok) {
            return sendError(502, `Viettel AI trả lỗi HTTP ${audio.status}.`)
        }

        const contentType = audio.headers.get('Content-Type') ?? ''
        if (!contentType.startsWith('audio/') && !contentType.startsWith('application/octet-stream')) {
            return sendError(502, 'Viettel AI chưa trả về dữ liệu âm thanh.')
        }

        return new Response(audio.body, {
            headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' }
        })
    } catch {
        return sendError(502, 'Không nhận được âm thanh từ Viettel AI.')
    }
}
