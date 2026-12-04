
export type PersonalArticle = {
    sourceUrl: string
    title: string
    description: string
    timestamp: number
}

type ArticleInformation = {
    sourceUrl: string
    title: string
    description: string
}

const SAVED_KEY = 'goc-tin-saved-articles'
const HISTORY_KEY = 'goc-tin-reading-history'

function readArticles(key: string): PersonalArticle[] {
    try {
        const text = window.localStorage.getItem(key)

        if (text === null) {
            return []
        }

        const data: unknown = JSON.parse(text)

        if (!Array.isArray(data)) {
            return []
        }

        const articles: PersonalArticle[] = []

        for (const item of data) {
            if (typeof item !== 'object' || item === null) {
                continue
            }

            if (
                !('sourceUrl' in item) ||
                !('title' in item) ||
                !('description' in item) ||
                !('timestamp' in item)
            ) {
                continue
            }

            if (
                typeof item.sourceUrl !== 'string' ||
                typeof item.title !== 'string' ||
                typeof item.description !== 'string' ||
                typeof item.timestamp !== 'number' ||
                !Number.isFinite(item.timestamp)
            ) {
                continue
            }

            articles.push({
                sourceUrl: item.sourceUrl,
                title: item.title,
                description: item.description,
                timestamp: item.timestamp
            })
        }

        articles.sort((first, second) => second.timestamp - first.timestamp)

        return articles
    } catch {
        return []
    }
}

function savedArticlesKey(userId: number): string {
    return `${SAVED_KEY}:${userId}`
}

export function getSavedArticles(userId: number): PersonalArticle[] {
    return readArticles(savedArticlesKey(userId))
}

export function isArticleSaved(userId: number, sourceUrl: string): boolean {
    return getSavedArticles(userId).some((item) => item.sourceUrl === sourceUrl)
}

export function toggleSavedArticle(
    userId: number,
    article: ArticleInformation,
): boolean {
    const savedArticles = getSavedArticles(userId)
    const alreadySaved = savedArticles.some((item) => item.sourceUrl === article.sourceUrl)

    if (alreadySaved) {
        const remainingArticles = savedArticles.filter(
            (item) => item.sourceUrl !== article.sourceUrl,
        )
        window.localStorage.setItem(
            savedArticlesKey(userId),
            JSON.stringify(remainingArticles),
        )
        return false
    }

    const newArticle: PersonalArticle = {
        ...article,
        timestamp: Date.now(),
    }

    window.localStorage.setItem(
        savedArticlesKey(userId),
        JSON.stringify([newArticle, ...savedArticles]),
    )
    return true
}

export function removeSavedArticle(userId: number, sourceUrl: string): void {
    const remainingArticles = getSavedArticles(userId).filter(
        (item) => item.sourceUrl !== sourceUrl,
    )

    window.localStorage.setItem(
        savedArticlesKey(userId),
        JSON.stringify(remainingArticles),
    )
}

function readingHistoryKey(userId: number | null): string {
    return `${HISTORY_KEY}:${userId ?? 'guest'}`
}

export function getReadingHistory(userId: number | null): PersonalArticle[] {
    return readArticles(readingHistoryKey(userId))
}

const READING_PROGRESS_PREFIX = 'goc-tin-reading-progress:'

function articleReadingKey(
    prefix: string,
    userId: number | null,
    sourceUrl: string,
): string {
    return `${prefix}${userId ?? 'guest'}:${sourceUrl}`
}

export function saveReadingProgress(userId: number | null,sourceUrl: string, percent: number): void {
    try {
        window.localStorage.setItem(
            articleReadingKey(READING_PROGRESS_PREFIX, userId, sourceUrl),
            String(percent),
        )
    } catch {
    }
}

export function getReadingProgress(userId: number | null,sourceUrl: string): number | null {
    try {
        const value = window.localStorage.getItem(
            articleReadingKey(READING_PROGRESS_PREFIX, userId, sourceUrl)
        )
        if (value === null) {
            return null
        }
        const percent = Number(value)

        if (!Number.isInteger(percent) || percent < 1 || percent > 100) {
            return null}
        return percent
    } catch {
        return null
    }
}

const READING_MARK_PREFIX = 'goc-tin-reading-mark:'

export type ReadingMark = {
    paragraphIndex: number
    paragraphText: string
}

export function saveReadingMark(userId: number | null,sourceUrl: string, mark: ReadingMark): void {
    localStorage.setItem(
        articleReadingKey(READING_MARK_PREFIX, userId, sourceUrl),
        JSON.stringify(mark)
    )
}

export function getReadingMark(userId: number | null,sourceUrl: string): ReadingMark | null {
    try {
        const raw = localStorage.getItem(articleReadingKey(READING_MARK_PREFIX, userId, sourceUrl))
        if (raw === null) return null

        const mark = JSON.parse(raw) as Partial<ReadingMark> | null

        if (
            typeof mark?.paragraphIndex !== 'number' ||
            !Number.isInteger(mark.paragraphIndex) ||
            mark.paragraphIndex < 0 ||
            typeof mark.paragraphText !== 'string' ||
            !mark.paragraphText.trim()
        ) {
            return null
        }

        return {
            paragraphIndex: mark.paragraphIndex,
            paragraphText: mark.paragraphText
        }
    } catch {
        return null
    }
}

export function recordArticleView(
    userId: number | null,
    article: ArticleInformation,
): void {
    const previousHistory = getReadingHistory(userId)
    const remainingHistory = previousHistory.filter(
        (item) => item.sourceUrl !== article.sourceUrl,
    )

    const recentlyViewed: PersonalArticle = {
        sourceUrl: article.sourceUrl,
        title: article.title,
        description: article.description,
        timestamp: Date.now(),
    }

    window.localStorage.setItem(
        readingHistoryKey(userId),
        JSON.stringify([recentlyViewed, ...remainingHistory]),
    )
}