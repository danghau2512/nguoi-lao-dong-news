import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import BreakingNewsBar from '../components/BreakingNewsBar'
import Header from '../components/Header'
import LatestNewsTicker from '../components/LatestNewsTicker'
import Footer from '../components/Footer'
import RouteLoading from '../components/RouteLoading'

export default function MainLayout() {
    const { pathname } = useLocation()
    const isHomePage = pathname === '/'

    return (
        <div className={isHomePage ? 'app-layout app-layout--home' : 'app-layout'}>
            <LatestNewsTicker />
            <Header />
            {isHomePage && <BreakingNewsBar />}

            <main className={isHomePage ? 'container page-content page-content--home' : 'container page-content'}>
                <Suspense fallback={<RouteLoading />}>
                    <Outlet />
                </Suspense>
            </main>

            <Footer />
        </div>
    )
}
