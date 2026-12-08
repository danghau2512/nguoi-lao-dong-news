import { useRef, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, CircleAlert, Highlighter, LoaderCircle, X } from 'lucide-react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'

import { fetchArticleDetail } from '../services/articleService'
import {
    recordArticleView,
    getReadingProgress,
    saveReadingProgress,
    getReadingMark,
    saveReadingMark
} from '../services/personalStorage'
import { toggleSave } from '../store/savedArticlesSlice'
import type { AppDispatch, RootState } from '../store/store'

import ArticleToolbar from '../components/ArticleToolbar'
import ArticleComments from '../components/ArticleComments'
import ArticleAiAssistant from '../components/ArticleAiAssistant'
import ArticleLoading from '../components/ArticleLoading'
import ArticleRelatedNews from '../components/ArticleRelatedNews'
import RecentlyRead from '../components/RecentlyRead'

import {
    ARTICLE_AUDIO_VOICES,
    DEFAULT_ARTICLE_AUDIO_VOICE
} from '../constants/articleAudioVoices'
import { useArticleAudio } from '../hooks/useArticleAudio'
import { getArticleSpeechText } from '../utils/articleSpeechText'

import './ArticlePage.css'
import './ArticleSave.css'


type ArticleDetail = Awaited<ReturnType<typeof fetchArticleDetail>>

const fontSizeLabels: Record<number, string> = {
    16: 'Nhỏ',
    18: 'Vừa',
    20: 'Lớn',
    22: 'Rất lớn'
}

export default function ArticlePage() {
    const [searchParams] = useSearchParams()
    const userId = useSelector((state: RootState) => state.auth.user?.id ?? null)


    const sourceUrl = searchParams.get('url')?.trim() ?? ''
    const shouldResume = searchParams.get('resume') === '1'

    useEffect(() => {
        if (!shouldResume) {
            window.scrollTo(0, 0)
        }
    }, [sourceUrl, shouldResume])


    return (
        <ArticleDetailView
            key={`${userId ?? 'guest'}:${sourceUrl}:${shouldResume}`}
            sourceUrl={sourceUrl}
            shouldResume={shouldResume}
        />
    )
}

function isValidArticleUrl(sourceUrl: string): boolean {
    try {
        const url = new URL(sourceUrl)

        return (
            url.origin === 'https://laodong.vn' &&
            !url.username && !url.password &&
            url.pathname.endsWith('.ldo')
        )
    } catch {
        return false
    }
}

function ArticleDetailView({ sourceUrl, shouldResume}: {
    sourceUrl: string
    shouldResume: boolean
}) {
    const dispatch = useDispatch<AppDispatch>()
    const user = useSelector((state: RootState) => state.auth.user)
    const userId = user?.id ?? null
    const navigate = useNavigate()
    const location = useLocation()
    const returnTo = location.pathname + location.search + location.hash
    const [shouldRedirectLogin, setShouldRedirectLogin] = useState(false)
    const [article, setArticle] = useState<ArticleDetail | null>(null)
    const [error, setError] = useState('')
    const headline = useSelector((state: RootState) =>
        state.news.byCategory.home?.articles.find((item) => item.sourceUrl === sourceUrl)
    )
    const [retryCount, setRetryCount] = useState(0)
    const [fontSize, setFontSize] = useState<number>()
    const [playbackRate, setPlaybackRate] = useState(1)
    const [voice, setVoice] = useState(DEFAULT_ARTICLE_AUDIO_VOICE)
    const [isAudioSettingsOpen, setIsAudioSettingsOpen] = useState(false)
    const articleContentRef = useRef<HTMLDivElement>(null)
    const hasResumedRef = useRef(false)

    const [readingMark, setReadingMark] = useState(() => getReadingMark(userId,sourceUrl))
    const [markMessage, setMarkMessage] = useState('')
    const [markButtonPosition, setMarkButtonPosition] = useState<{
        top: number
        left: number
    } | null>(null)

    const contentHtml = article?.contentHtml
    const articleBodyHtml = useMemo(
        () => ({ __html: contentHtml ?? '' }),
        [contentHtml]
    )
    const [readingProgress, setReadingProgress] = useState(0)

    const { status, audioError, playArticle, pauseArticle, resumeArticle } = useArticleAudio(playbackRate)
    const isSaved = useSelector((state: RootState) =>
        state.savedArticles.items.some((item) => item.sourceUrl === sourceUrl)
    )

    const [saveMessage, setSaveMessage] = useState('')

    const [saveMessageType, setSaveMessageType] =
        useState<'success' | 'error'>('success')

    let sourceError = ''

    if (sourceUrl === '') {
        sourceError = 'Thiếu URL bài viết.'
    } else if (isValidArticleUrl(sourceUrl) === false) {
        sourceError = 'URL bài viết không hợp lệ.'
    }

    useEffect(() => {
        if (sourceError !== '') {
            return
        }

        let ignore = false

        fetchArticleDetail(sourceUrl)
            .then((detail) => {
                if (ignore === true) {
                    return
                }

                setArticle(detail)

                try {
                    recordArticleView(userId, {
                        sourceUrl,
                        title: detail.title,
                        description: detail.description,
                    })
                } catch (storageError) {
                    console.error(
                        'Không thể lưu lịch sử xem bài:',
                        storageError
                    )
                }
            })
            .catch((caughtError: unknown) => {
                if (ignore === true) {
                    return
                }

                if (
                    caughtError instanceof Error &&
                    caughtError.message !== ''
                ) {
                    setError(caughtError.message)
                } else {
                    setError('Không tải được bài viết.')
                }
            })

        return () => {
            ignore = true
        }
    }, [sourceUrl, sourceError, retryCount, userId])

    useEffect(() => {
        if (saveMessage === '') {
            return
        }

        const timeoutId = window.setTimeout(() => {
            setSaveMessage('')
        }, 3000)

        return () => {
            window.clearTimeout(timeoutId)
        }
    }, [saveMessage])

    useEffect(() => {
        if (!shouldRedirectLogin) {
            return
        }

        const timeoutId = window.setTimeout(() => {
            navigate('/dang-nhap', { state: { returnTo } })
        }, 1200)

        return () => {
            window.clearTimeout(timeoutId)
        }
    }, [shouldRedirectLogin, navigate, returnTo])

    function handleRetry() {
        setError('')
        setRetryCount((count) => count + 1)
    }

    function handleToggleSave() {
        if (article === null) {
            return
        }

        if (user === null) {
            setSaveMessageType('error')
            setSaveMessage('Vui lòng đăng nhập để lưu bài viết.')
            setShouldRedirectLogin(true)
            return
        }

        try {
            const nextSaved = !isSaved

            dispatch(
                toggleSave({
                    userId: user.id,
                    article: {
                        sourceUrl,
                        title: article.title,
                        description: article.description,
                    },
                }),
            )

            setSaveMessageType('success')

            if (nextSaved === true) {
                setSaveMessage('Đã lưu bài viết thành công!')
            } else {
                setSaveMessage('Đã bỏ lưu bài viết thành công!')
            }
        } catch {
            setSaveMessageType('error')
            setSaveMessage(
                'Không thể lưu bài viết. Hãy kiểm tra bộ nhớ trình duyệt.'
            )
        }
    }

    function focusCommentInput() {
        document.getElementById(
            'article-comment-content'
        )?.focus()
    }

    function handleFontSizeChange(size: number) {
        if (fontSize === size) {
            return
        }

        setFontSize(size)
        setSaveMessageType('success')
        setSaveMessage(
            `Đã đổi cỡ chữ: ${fontSizeLabels[size]}`
        )
    }

    function handlePrint() {
        window.print()
    }

    function handleCloseNotification() {
        setSaveMessage('')
    }

    useEffect(() => {
        const content = articleContentRef.current

        if (!content) {
            return
        }

        let lastSavedPercent = getReadingProgress(userId,sourceUrl)

        const updateReadingProgress = () => {
            const { top, bottom, height } =
                content.getBoundingClientRect()

            const viewportHeight = window.innerHeight
            const scrollDistance = height - viewportHeight

            const percent = scrollDistance <= 0
                ? (bottom <= viewportHeight ? 100 : 0)
                : Math.min(100, Math.max(0, (-top / scrollDistance) * 100))

            setReadingProgress(percent)
            return percent
        }

        let lastScrollPercent = Math.floor(updateReadingProgress())

        const handleScroll = () => {
            const percent = Math.floor(updateReadingProgress())

            if (percent === lastScrollPercent) {
                return
            }

            lastScrollPercent = percent

            if (percent > 0 && percent !== lastSavedPercent) {
                saveReadingProgress(userId,sourceUrl, percent)
                lastSavedPercent = percent
            }
        }

        window.addEventListener('scroll', handleScroll, { passive: true })
        window.addEventListener('resize', updateReadingProgress)

        const observer = new ResizeObserver(updateReadingProgress)
        observer.observe(content)

        return () => {
            window.removeEventListener('scroll', handleScroll)
            window.removeEventListener('resize', updateReadingProgress)
            observer.disconnect()
        }
    }, [article, sourceUrl])

    useEffect(() => {
        function updateMarkButton() {
            const content = articleContentRef.current
            const selection = window.getSelection()

            if (!content || !selection || !selection.rangeCount || !selection.toString().trim()) {
                setMarkButtonPosition(null)
                return
            }

            const range = selection.getRangeAt(0)
            const startNode = range.startContainer
            const startElement = startNode instanceof Element
                ? startNode
                : startNode.parentElement

            const paragraph = startElement?.closest('p')

            if (!paragraph || !content.contains(paragraph) || !paragraph.contains(range.endContainer)) {
                setMarkButtonPosition(null)
                return
            }

            const rect = range.getBoundingClientRect()
            const buttonWidth = Math.min(200, window.innerWidth - 16)

            setMarkButtonPosition({
                top: rect.top >= 56 ? rect.top - 48 : rect.bottom + 8,
                left: Math.max(8, Math.min(rect.left, window.innerWidth - buttonWidth - 8))
            })
        }

        function hideMarkButton() {
            setMarkButtonPosition(null)
        }

        document.addEventListener('selectionchange', updateMarkButton)
        window.addEventListener('scroll', hideMarkButton)
        window.addEventListener('resize', hideMarkButton)

        return () => {
            document.removeEventListener('selectionchange', updateMarkButton)
            window.removeEventListener('scroll', hideMarkButton)
            window.removeEventListener('resize', hideMarkButton)
        }
    }, [])

    useEffect(() => {
        if (!markMessage) return

        const timeout = window.setTimeout(() => setMarkMessage(''), 2500)

        return () => window.clearTimeout(timeout)
    }, [markMessage])

    function handleMarkReadingPlace() {
        const content = articleContentRef.current
        const selection = window.getSelection()

        if (!content || !selection || !selection.toString().trim()) {
            setMarkMessage('Hãy bôi chọn chữ trong thân bài trước.')
            return
        }

        const range = selection.getRangeAt(0)
        const paragraphs = Array.from(content.querySelectorAll('p'))

        const paragraphIndex = paragraphs.findIndex((paragraph) =>
            paragraph.contains(range.startContainer) &&
            paragraph.contains(range.endContainer)
        )

        if (paragraphIndex === -1) {
            setMarkMessage('Hãy bôi chọn chữ trong cùng một đoạn văn.')
            return
        }

        const mark = {
            paragraphIndex,
            paragraphText: paragraphs[paragraphIndex].textContent?.trim() ?? ''
        }

        try {
            saveReadingMark(userId,sourceUrl, mark)
            setReadingMark(mark)
            selection.removeAllRanges()
            setMarkButtonPosition(null)
            setMarkMessage('Đã lưu chỗ đọc tại đây.')
        } catch {
            setMarkMessage('Trình duyệt không lưu được dấu. Hãy thử lại.')
        }
    }

    useEffect(() => {
        const content = articleContentRef.current
        if (!content || !readingMark) return

        const paragraphs = Array.from(content.querySelectorAll('p'))
        const savedParagraph = paragraphs[readingMark.paragraphIndex]

        const markedParagraph =
            savedParagraph?.textContent?.trim() === readingMark.paragraphText
                ? savedParagraph
                : paragraphs.find(
                    (paragraph) => paragraph.textContent?.trim() === readingMark.paragraphText
                )

        markedParagraph?.classList.add('article-page__marked-paragraph')
        if (shouldResume && markedParagraph && !hasResumedRef.current) {
            hasResumedRef.current = true
            markedParagraph.scrollIntoView({ block: 'center' })
        }

        return () => {
            markedParagraph?.classList.remove('article-page__marked-paragraph')
        }
    }, [articleBodyHtml, readingMark, shouldResume])

    const errorMessage = sourceError || error

    if (article === null) {
        if (errorMessage === '') {
            return <ArticleLoading />
        }

        return (
            <section className="article-page">
                {headline && !sourceError && (
                    <header className="article-page__header">
                        <h1 className="article-page__title">{headline.title}</h1>
                        <p className="article-page__description">{headline.description}</p>
                    </header>
                )}
                <p role="alert">{errorMessage}</p>

                {error !== '' && sourceError === '' ? (
                    <p>
                        <button type="button" onClick={handleRetry}>Thử lại</button>
                        {' · '}
                        <a href={sourceUrl}>Đọc bài gốc trên Lao Động</a>
                    </p>
                ) : null}

                <Link to="/">
                    Quay lại trang chủ
                </Link>
            </section>
        )
    }

    const listenControl = {
        idle: {
            label: 'Đọc bài',
            onClick: () => {
                const text = getArticleSpeechText(article.title, article.contentHtml)
                playArticle(text, voice)
            },
        },
        loading: { label: 'Đọc bài', onClick: undefined },
        ready: { label: 'Đọc bài', onClick: resumeArticle },
        playing: { label: 'Tạm dừng', onClick: pauseArticle },
        paused: { label: 'Tiếp tục', onClick: resumeArticle },

    }[status]
    const isGeneratingAudio = status === 'loading'
    const toastType = isGeneratingAudio ? 'loading' : saveMessageType
    const toastMessage = isGeneratingAudio ? 'Đang tạo âm thanh…' : saveMessage

    const ToastIcon = {
        loading: LoaderCircle,
        success: CheckCircle2,
        error: CircleAlert,
    }[toastType]
    return (
        <div className="article-layout">
            <article className="article-page">
                <div
                    className="article-reading-progress"
                    role="progressbar"
                    aria-label="Tiến trình đọc bài"
                    aria-valuenow={Math.round(readingProgress)}
                    style={{ width: `${readingProgress}%` }}
                />

                {toastMessage && (
                    <div
                        className={`article-save-toast article-save-toast-${toastType}`}
                        role={toastType === 'error' ? 'alert' : 'status'}
                    >
                        <div className="article-save-toast-icon">
                            <ToastIcon size={23} aria-hidden="true" />
                        </div>

                        <div className="article-save-toast-content">
                            <strong>
                                {toastType === 'error' ? 'Có lỗi xảy ra' : 'Thông báo'}
                            </strong>
                            <p>{toastMessage}</p>
                        </div>

                        {!isGeneratingAudio && (
                            <button
                                type="button"
                                className="article-save-toast-close"
                                onClick={handleCloseNotification}
                                aria-label="Đóng thông báo"
                            >
                                <X size={19} aria-hidden="true" />
                            </button>
                        )}
                    </div>
                )}

                <header className="article-page__header">
                    <h1 className="article-page__title">
                        {article.title}
                    </h1>

                    {article.description !== '' ? (
                        <p className="article-page__description">
                            {article.description}
                        </p>
                    ) : null}

                    <ArticleToolbar
                        sourceUrl={sourceUrl}
                        title={article.title}
                        onFeedback={focusCommentInput}
                        onPrint={handlePrint}
                        author={article.author}
                        publishedAt={article.publishedAt}
                        readingMinutes={article.readingMinutes}
                        isSaved={user !== null && isSaved}
                        onToggleSave={handleToggleSave}
                        onFontSizeChange={handleFontSizeChange}
                        onListen={article.contentHtml ? listenControl.onClick : undefined}
                        onAudioSettings={article.contentHtml ? () => setIsAudioSettingsOpen((open) => !open) : undefined}
                        audioSettings={isAudioSettingsOpen && (
                            <>
                                <strong>Cài đặt đọc bài</strong>

                                <label>
                                    Giọng đọc
                                    <select value={voice} onChange={(event) => setVoice(event.target.value)}>
                                        {ARTICLE_AUDIO_VOICES.map(({ id, label }) => (
                                            <option key={id} value={id}>{label}</option>
                                        ))}
                                    </select>
                                </label>

                                <label>
                                    Tốc độ đọc
                                    <select
                                        value={playbackRate}
                                        onChange={(event) => setPlaybackRate(Number(event.target.value))}
                                    >
                                        <option value={0.75}>0,75×</option>
                                        <option value={1}>1×</option>
                                        <option value={1.25}>1,25×</option>
                                        <option value={1.5}>1,5×</option>
                                    </select>
                                </label>

                                {status !== 'idle' && (
                                    <small>Giọng đã chọn áp dụng từ lượt đọc tiếp theo.</small>
                                )}
                            </>
                        )}
                        listenLabel={listenControl.label}
                    />

                    {audioError && <p role="alert">{audioError}</p>}
                </header>

                {markButtonPosition && (
                    <button
                        type="button"
                        className="article-page__mark-popup"
                        style={{
                            top: markButtonPosition.top,
                            left: markButtonPosition.left
                        }}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={handleMarkReadingPlace}
                    >
                        <Highlighter size={16} aria-hidden="true" />
                        Đánh dấu chỗ đọc
                    </button>
                )}

                <div
                    role="status"
                    className={markMessage ? 'article-page__mark-toast' : undefined}
                >
                    {markMessage}
                </div>

                {article.isVideo && (
                    <div className="article-page__video">
                        {article.videoUrl && (
                            <video src={article.videoUrl} controls playsInline preload="metadata" aria-label={article.title} />
                        )}
                        <a href={sourceUrl}>Xem video trên Lao Động</a>
                    </div>
                )}
                <div
                    className="article-page__content"
                    ref={articleContentRef}
                    style={{ fontSize }}
                    dangerouslySetInnerHTML={articleBodyHtml}
                />
                <ArticleComments
                    key={sourceUrl}
                    sourceUrl={sourceUrl}
                />

                <Link
                    className="article-page__back"
                    to="/"
                >
                    Quay lại trang chủ
                </Link>
            </article>

            <div className="article-sidebar">
                {article.contentHtml && <ArticleAiAssistant
                    title={article.title}
                    contentHtml={article.contentHtml}
                />}
                <ArticleRelatedNews sourceUrl={sourceUrl} />
                <RecentlyRead userId={userId} sourceUrl={sourceUrl} />
            </div>
        </div>
    )
}
