import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { homeCategories } from '../constants/categories'
import { useCategoryNews } from '../hooks/useCategoryNews'
import { formatPublishedTime } from '../utils/newsTime'
import NewsCard from './NewsCard'
import NewsStatus from './NewsStatus'
import './HomeCategorySections.css'

type SectionProps = (typeof homeCategories)[number]

function CategoryStories({ slug }: { slug: string }) {
    const { articles, status, error, retry } = useCategoryNews(slug)
    const [lead, ...related] = articles.slice(0, 4)

    if (!lead) {
        if (status === 'loading' || status === 'idle') {
            return <NewsStatus type="loading" />
        }

        if (status === 'failed') {
            return (
                <>
                    <NewsStatus type="error" message={error ?? undefined} />
                    <button className="home-page-button" type="button" onClick={retry}>
                        Thử lại
                    </button>
                </>
            )
        }

        return <NewsStatus type="empty" />
    }

    const published = lead.publishedAt ? formatPublishedTime(lead.publishedAt) : null

    return (
        <div className="home-category__stories">
            <div className="home-page-lead home-category__lead">
                <NewsCard {...lead} />
            </div>

            <div className="home-page-related home-category__related">
                {related.map((article) => <NewsCard key={article.id} {...article} />)}
            </div>

            {(lead.description || published) && (
                <aside className="home-category__summary" aria-label="Thông tin bài chính">
                    <h3>Tóm tắt bài chính</h3>
                    {lead.description && <p>{lead.description}</p>}
                    {published && <time dateTime={published.dateTime}>{published.label}</time>}
                </aside>
            )}
        </div>
    )
}

function HomeCategorySection({ slug, name, children }: SectionProps) {
    const sectionRef = useRef<HTMLElement>(null)
    const [ready, setReady] = useState(() => typeof IntersectionObserver === 'undefined')

    useEffect(() => {
        const section = sectionRef.current
        if (!section || typeof IntersectionObserver === 'undefined') {
            return
        }

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setReady(true)
                observer.disconnect()
            }
        }, { rootMargin: '240px 0px' })

        observer.observe(section)
        return () => observer.disconnect()
    }, [])

    const headingId = 'home-category-' + slug

    return (
        <section ref={sectionRef} className="home-category" aria-labelledby={headingId}>
            <div className="home-category__heading">
                <h2 id={headingId}>{name}</h2>

                {children.length > 0 && (
                    <nav className="home-category__children" aria-label={'Danh mục con của ' + name}>
                        {children.map((child) => child.hasRss ? (
                            <Link key={child.slug} to={'/chuyen-muc/' + child.slug}>
                                {child.name}
                            </Link>
                        ) : (
                            <a key={child.slug} href={'https://laodong.vn/' + child.slug}>
                                {child.name}
                            </a>
                        ))}
                    </nav>
                )}

                <Link
                    className="home-category__more"
                    to={'/chuyen-muc/' + slug}
                    aria-label={'Xem thêm ' + name}
                >
                    Xem thêm <span aria-hidden="true">→</span>
                </Link>
            </div>

            {ready ? <CategoryStories slug={slug} /> : <div className="home-category__placeholder" />}
        </section>
    )
}

export default function HomeCategorySections() {
    return (
        <div className="home-category-list">
            {homeCategories.map((section) => (
                <HomeCategorySection key={section.slug} {...section} />
            ))}
        </div>
    )
}
