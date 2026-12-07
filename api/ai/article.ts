import { handleArticleAiRequest } from '../../server/articleAi.ts'

export function POST(req: Request) {
  return handleArticleAiRequest(req, process.env.GEMINI_API_KEY, process.env.GEMINI_MODEL)
}
