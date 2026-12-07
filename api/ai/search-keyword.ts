import { handleSearchKeywordRequest } from '../../server/articleAi.ts'

export function POST(req: Request) {
  return handleSearchKeywordRequest(
    req,
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_SEARCH_MODEL || process.env.GEMINI_MODEL
  )
}
