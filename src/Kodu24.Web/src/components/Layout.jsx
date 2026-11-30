import { Outlet, useLocation, useMatch } from 'react-router'
import ErrorBoundary from './ErrorBoundary.jsx'
import Footer from './Footer.jsx'
import Header from './Header.jsx'
import InquiryToast from './InquiryToast.jsx'

/** Kõigi lehtede ühine raam: päis, sisu ja jalus. */
export default function Layout() {
  const { pathname } = useLocation()
  const onInquiriesPage = useMatch('/inquiries')
  return (
    <div className="app">
      <Header />
      <main className="main container">
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
      {!onInquiriesPage && <InquiryToast />}
    </div>
  )
}
