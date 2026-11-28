import { Outlet, useLocation } from 'react-router'
import ErrorBoundary from './ErrorBoundary.jsx'
import Footer from './Footer.jsx'
import Header from './Header.jsx'
import InquiryToast from './InquiryToast.jsx'

/** Kõigi lehtede ühine raam: päis, sisu ja jalus. */
export default function Layout() {
  const { pathname } = useLocation()
  return (
    <div className="app">
      <Header />
      <main className="main container">
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
      <InquiryToast />
    </div>
  )
}
