import { handleViettelSttRequest } from '../server/viettelStt.ts'

export function POST(req: Request) {
  return handleViettelSttRequest(req, process.env.VIETTEL_STT_TOKEN || process.env.VIETTEL_AI_TOKEN)
}
