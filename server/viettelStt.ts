import { readBody, sendJson } from './http.ts'

const VIETTEL_STT_URL = 'https://viettelai.vn/asr/recognize'

const MAX_AUDIO_SIZE = 2 * 1024 * 1024

function getTranscript(value: unknown): string {
    if (typeof value === 'string') {
        return value.trim()
    }

    if (Array.isArray(value)) {
        for (const item of value) {
            const text = getTranscript(item)

            if (text !== '') {
                return text
            }
        }

        return ''
    }

    if (typeof value !== 'object' || value === null) {
        return ''
    }

    const data = value as Record<string, unknown>

    for (const key of [
        'transcript',
        'text',
        'utterance',
        'sentence',
        'transcription'
    ]) {
        if (typeof data[key] === 'string') {
            return data[key].trim()
        }
    }

    for (const key of [
        'response',
        'result',
        'results',
        'hypotheses',
        'alternatives',
        'segments',
        'data'
    ]) {
        if (data[key] !== undefined) {
            const text = getTranscript(data[key])

            if (text !== '') {
                return text
            }
        }
    }

    return ''
}

export async function handleViettelSttRequest(
    req: Request,
    token?: string
) {
    if (req.method !== 'POST') {


        return Response.json({ message: 'API chỉ hỗ trợ phương thức POST.' }, { status: 405, headers: { Allow: 'POST' } })
    }

    if (!token || token.trim() === '') {
        return sendJson(503, {
            message: 'Chưa cấu hình Viettel STT token.'
        })
    }

    const contentType = req.headers.get('content-type') ?? ''

    if (!contentType.startsWith('audio/wav')) {
        return sendJson(415, {
            message: 'File gửi lên phải có định dạng WAV.'
        })
    }

    let audioBuffer: Buffer | null
    try {
        audioBuffer = await readBody(req, MAX_AUDIO_SIZE)
    } catch {
        return sendJson(400, { message: 'Không đọc được dữ liệu ghi âm.' })
    }
    if (!audioBuffer) {
        return sendJson(413, { message: 'File ghi âm vượt quá 2MB.' })
    }

    if (
        audioBuffer.length < 44 ||
        audioBuffer.toString('ascii', 0, 4) !== 'RIFF' ||
        audioBuffer.toString('ascii', 8, 12) !== 'WAVE'
    ) {
        return sendJson(400, {
            message: 'Nội dung file WAV không hợp lệ.'
        })
    }

    const formData = new FormData()

    formData.append(
        'file',
        new Blob([new Uint8Array(audioBuffer)], {
            type: 'audio/wav'
        }),
        'voice-search.wav'
    )

    formData.append('token', token.trim())

    try {
        const response = await fetch(VIETTEL_STT_URL, {
            method: 'POST',
            headers: {
                accept: '*/*'
            },
            body: formData,
            signal: AbortSignal.timeout(30000)
        })

        let result: unknown

        try {
            result = await response.json()
        } catch {
            return sendJson(502, {
                message: 'Viettel STT không trả về JSON hợp lệ.'
            })
        }

        if (
            typeof result !== 'object' ||
            result === null ||
            Array.isArray(result)
        ) {
            return sendJson(502, {
                message: 'Dữ liệu trả về từ Viettel không hợp lệ.'
            })
        }

        const data = result as Record<string, unknown>

        if (!response.ok || data.code !== 200) {
            const errorCode = typeof data.code === 'number'
                ? data.code
                : response.status

            const apiMessage = typeof data.message === 'string'
                ? data.message
                : 'Không xác định được nguyên nhân.'

            console.error(
                'Lỗi Viettel STT:',
                'HTTP:', response.status,
                'Code:', data.code,
                'Message:', apiMessage
            )

            if (errorCode === 401) {
                return sendJson(502, {
                    message:
                        'Viettel STT chưa xác thực được token. ' +
                        'Kiểm tra token trong file .env.'
                })
            }

            if (errorCode === 403) {
                return sendJson(502, {
                    message:
                        'Token hiện tại không có quyền sử dụng Viettel STT.'
                })
            }

            if (errorCode === 400) {
                return sendJson(502, {
                    message:
                        'Viettel STT báo dữ liệu đầu vào không hợp lệ.'
                })
            }

            return sendJson(502, {
                message:
                    'Viettel STT trả về lỗi. HTTP ' +
                    response.status +
                    ', mã API ' +
                    String(data.code ?? 'không có') +
                    '.'
            })
        }

        if (data.response === undefined || data.response === null) {
            return sendJson(502, {
                message:
                    'Viettel STT trả về thành công nhưng thiếu kết quả.'
            })
        }

        console.log(
            'Viettel STT response:',
            JSON.stringify(data.response, null, 2)
        )

        const transcript = getTranscript(data.response)

        console.log('Văn bản trích xuất:', transcript)

        if (transcript === '') {
            console.error(
                'Không tìm thấy trường văn bản trong response Viettel.'
            )

            return sendJson(502, {
                message:
                    'Chưa đọc được văn bản từ phản hồi Viettel STT. ' +
                    'Cần kiểm tra cấu trúc response thực tế.'
            })
        }

        return sendJson(200, {
            transcript: transcript
        })
    } catch (error) {
        console.error('Lỗi gọi Viettel STT:', error)

        if (error instanceof Error) {
            console.error('Tên lỗi:', error.name)
            console.error('Thông báo lỗi:', error.message)
            console.error('Nguyên nhân gốc:', error.cause)
        }

        return sendJson(502, {
            message: 'Không thể kết nối Viettel Speech-to-Text.'
        })
    }
}
