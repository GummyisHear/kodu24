import { useState } from 'react'
import { Link } from 'react-router'
import { getAdminListings, restoreListing } from '../../api/admin.js'
import { deleteListing } from '../../api/listings.js'
import { formatDate, formatPrice } from '../../utils/format.js'
import ErrorMessage from '../ErrorMessage.jsx'
import Loading from '../Loading.jsx'
import Pagination from '../Pagination.jsx'
import { useAdminQuery } from './useAdminQuery.js'

const STATUS_OPTIONS = [
  ['all', 'Kõik'],
  ['active', 'Kehtivad'],
  ['deleted', 'Kustutatud'],
]
const PAGE_SIZE = 20

/**
 * Kõik kuulutused, ka kustutatud (API kasutab siin IgnoreQueryFilters'it).
 * Kehtivat kuulutust saab muuta või kustutada, kustutatut taastada.
 */
export default function AdminListings() {
  const [params, setParams] = useState({ q: '', status: 'all', page: 1, pageSize: PAGE_SIZE })
  const [search, setSearch] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState(null)
  // "Praegune aeg" üks kord, et renderdamine oleks puhas (vt MyListingsPage).
  const [now] = useState(() => Date.now())
  const { result, error, loading, reload } = useAdminQuery(getAdminListings, params)

  function handleSubmit(event) {
    event.preventDefault()
    setParams((current) => ({ ...current, q: search.trim(), page: 1 }))
  }

  async function runAction(listing, action, confirmText, doneText) {
    if (!window.confirm(confirmText)) return
    setActionError('')
    setNotice('')
    setBusyId(listing.id)
    try {
      await action(listing.id)
      setNotice(doneText)
      reload()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = (listing) =>
    runAction(
      listing,
      deleteListing,
      `Kas kustutada kuulutus „${listing.title}”? Seda saab hiljem taastada.`,
      `Kuulutus „${listing.title}” on kustutatud.`,
    )

  const handleRestore = (listing) =>
    runAction(
      listing,
      restoreListing,
      `Kas taastada kuulutus „${listing.title}”? Aegunud kuulutus saab 30 päeva juurde.`,
      `Kuulutus „${listing.title}” on taastatud.`,
    )

  return (
    <div>
      <form className="admin-toolbar" onSubmit={handleSubmit} role="search">
        <label className="admin-toolbar__field">
          Otsi
          <input
            type="search"
            value={search}
            maxLength={100}
            placeholder="Pealkiri, aadress või e-post"
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label className="admin-toolbar__field">
          Olek
          <select value={params.status} onChange={(e) => setParams((c) => ({ ...c, status: e.target.value, page: 1 }))}>
            {STATUS_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="button">
          Otsi
        </button>
        {result && <span className="muted admin-toolbar__count">Leitud: {result.totalCount}</span>}
      </form>

      {notice && (
        <p className="success" role="status">
          {notice}
        </p>
      )}
      <ErrorMessage message={error} onRetry={reload} />
      <ErrorMessage message={actionError} />
      {!result && loading && <Loading text="Laen kuulutusi…" />}

      {result && (
        <div className={loading ? 'table-scroll card is-loading' : 'table-scroll card'}>
          <table className="table table--wide">
            <thead>
              <tr>
                <th scope="col">Kuulutus</th>
                <th scope="col">Üürileandja</th>
                <th scope="col" className="table__num">
                  Hind
                </th>
                <th scope="col">Lisatud</th>
                <th scope="col">Olek</th>
                <th scope="col">
                  <span className="visually-hidden">Tegevused</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {result.items.length === 0 && (
                <tr>
                  <td colSpan={6} className="muted">
                    Ühtegi kuulutust ei leitud.
                  </td>
                </tr>
              )}
              {result.items.map((listing) => (
                <tr key={listing.id} className={listing.isDeleted ? 'table__row--muted' : undefined}>
                  <th scope="row">
                    {listing.isDeleted ? listing.title : <Link to={`/listings/${listing.id}`}>{listing.title}</Link>}
                    <span className="table__sub">
                      {listing.address}, {listing.districtName}
                    </span>
                  </th>
                  <td>
                    {listing.landlordName}
                    <span className="table__sub">{listing.landlordEmail}</span>
                  </td>
                  <td className="table__num">{formatPrice(listing.price)}</td>
                  <td>{formatDate(listing.createdAt)}</td>
                  <td>
                    <StatusBadge listing={listing} now={now} />
                  </td>
                  <td>
                    <div className="table__actions">
                      {listing.isDeleted ? (
                        <button
                          type="button"
                          className="button button--secondary"
                          disabled={busyId === listing.id}
                          onClick={() => handleRestore(listing)}
                        >
                          Taasta
                        </button>
                      ) : (
                        <>
                          <Link to={`/my-listings/${listing.id}/edit`} className="button button--secondary">
                            Muuda
                          </Link>
                          <button
                            type="button"
                            className="link-button link-button--danger"
                            disabled={busyId === listing.id}
                            onClick={() => handleDelete(listing)}
                          >
                            Kustuta
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {result && (
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          onChange={(page) => setParams((c) => ({ ...c, page }))}
        />
      )}
    </div>
  )
}

function StatusBadge({ listing, now }) {
  if (listing.isDeleted) {
    return <span className="badge badge--muted">Kustutatud {listing.deletedAt && formatDate(listing.deletedAt)}</span>
  }
  if (new Date(listing.expiresAt).getTime() < now) {
    return <span className="badge badge--muted">Aegunud</span>
  }
  return <span className="badge badge--success">Kehtib kuni {formatDate(listing.expiresAt)}</span>
}
