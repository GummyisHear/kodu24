import { useEffect, useState } from 'react'
import { getAdminStats } from '../../api/admin.js'
import { roleLabels } from '../../auth/roles.js'

/** Halduse avaleht: portaali arvud (GET /api/admin/stats). */
export default function AdminOverview() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getAdminStats()
      .then((data) => !cancelled && setStats(data))
      .catch((err) => !cancelled && setError(err.message))
    return () => {
      cancelled = true
    }
  }, [])

  if (error) {
    return (
      <p className="alert" role="alert">
        {error}
      </p>
    )
  }
  if (!stats) return <p className="muted">Laen ülevaadet…</p>

  const totalUsers = Object.values(stats.usersByRole).reduce((sum, n) => sum + n, 0)

  return (
    <div className="admin-overview">
      <section>
        <h2>Kasutajad</h2>
        <div className="stat-tiles">
          <Tile label="Kokku" value={totalUsers} />
          {Object.entries(stats.usersByRole).map(([role, count]) => (
            <Tile key={role} label={roleLabels[role] ?? role} value={count} />
          ))}
        </div>
      </section>

      <section>
        <h2>Sisu</h2>
        <div className="stat-tiles">
          <Tile label="Kehtivad kuulutused" value={stats.activeListings} />
          <Tile label="Kustutatud kuulutused" value={stats.deletedListings} />
          <Tile label="Päringud" value={stats.inquiries} detail={`${stats.unreadInquiries} lugemata`} />
          <Tile label="Lemmikud" value={stats.favorites} />
          <Tile label="Salvestatud otsingud" value={stats.savedSearches} />
          <Tile label="Teavitused" value={stats.notifications} />
        </div>
      </section>
    </div>
  )
}

function Tile({ label, value, detail }) {
  return (
    <div className="card stat-tile">
      <p className="stat-tile__label">{label}</p>
      <p className="stat-tile__value">{value}</p>
      {detail && <p className="muted stat-tile__detail">{detail}</p>}
    </div>
  )
}
