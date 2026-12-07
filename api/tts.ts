import { handleViettelTtsRequest } from '../server/viettelTts.ts'

export function POST(req: Request) {
  return handleViettelTtsRequest(req, process.env.VIETTEL_AI_TOKEN)
}
