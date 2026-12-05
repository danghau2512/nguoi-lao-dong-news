import { allCategories } from './categories'

export interface RssFeedConfig {
    categorySlug: string
    sourceUrl: string
    proxyPath: string
}

const feedSlugs = [
    'home',
    ...allCategories.filter((category) => category.hasRss).map((category) => category.slug),
]

export const rssFeeds: RssFeedConfig[] = feedSlugs.map((categorySlug) => {
    const rssPath = `/rss/${categorySlug}.rss`

    return {
        categorySlug,
        sourceUrl: `https://laodong.vn${rssPath}`,
        proxyPath: `/api/laodong${rssPath}`,
    }
})
