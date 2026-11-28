import { useSearchParams } from 'react-router'
import AdminListings from '../components/admin/AdminListings.jsx'
import AdminOverview from '../components/admin/AdminOverview.jsx'
import AdminUsers from '../components/admin/AdminUsers.jsx'

const TABS = [
  ['overview', 'Ülevaade'],
  ['users', 'Kasutajad'],
  ['listings', 'Kuulutused'],
]

/**
 * /admin: halduse paneel. Valitud vahekaart on aadressiribal (/admin?tab=users),
 * et lehe värskendamisel ja "Tagasi" nupuga jääks sama vaade. Ligipääs: admin (vt App.jsx).
 */
export default function AdminPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = TABS.some(([key]) => key === searchParams.get('tab')) ? searchParams.get('tab') : 'overview'

  return (
    <div className="admin">
      <h1>Haldus</h1>

      <div className="tabs" role="tablist" aria-label="Halduse vaated">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={tab === key ? 'tabs__tab tabs__tab--active' : 'tabs__tab'}
            onClick={() => setSearchParams(key === 'overview' ? {} : { tab: key })}
          >
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {tab === 'overview' && <AdminOverview />}
        {tab === 'users' && <AdminUsers />}
        {tab === 'listings' && <AdminListings />}
      </div>
    </div>
  )
}
