import { useState } from 'react'
import { changeUserRole, getAdminUsers } from '../../api/admin.js'
import { roleLabels, Roles } from '../../auth/roles.js'
import { useAuth } from '../../auth/useAuth.js'
import { formatDate } from '../../utils/format.js'
import ErrorMessage from '../ErrorMessage.jsx'
import Loading from '../Loading.jsx'
import Pagination from '../Pagination.jsx'
import { useAdminQuery } from './useAdminQuery.js'

/** Rollid, mida admin saab anda (teenusekonto rolli ei saa anda ega muuta, sama reegel mis API-s). */
const ASSIGNABLE_ROLES = [Roles.Seeker, Roles.Landlord, Roles.Admin]
const PAGE_SIZE = 20

/** Kasutajate otsing ja rollide muutmine. */
export default function AdminUsers() {
  const { user: me } = useAuth()
  const [params, setParams] = useState({ q: '', role: '', page: 1, pageSize: PAGE_SIZE })
  const [search, setSearch] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const { result, error, loading, reload } = useAdminQuery(getAdminUsers, params)

  function handleSubmit(event) {
    event.preventDefault()
    setParams((current) => ({ ...current, q: search.trim(), page: 1 }))
  }

  async function handleRoleChange(user, role) {
    const label = roleLabels[role]
    if (!window.confirm(`Kas muuta kasutaja ${user.fullName} roll: ${label}?`)) return
    setActionError('')
    setNotice('')
    try {
      await changeUserRole(user.id, role)
      setNotice(`${user.fullName} on nüüd ${label.toLowerCase()}. Uus roll kehtib pärast järgmist sisselogimist.`)
      reload()
    } catch (err) {
      setActionError(Object.values(err.fieldErrors ?? {})[0] ?? err.message)
    }
  }

  return (
    <div>
      <form className="admin-toolbar" onSubmit={handleSubmit} role="search">
        <label className="admin-toolbar__field">
          Otsi
          <input
            type="search"
            value={search}
            maxLength={100}
            placeholder="Nimi või e-post"
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label className="admin-toolbar__field">
          Roll
          <select value={params.role} onChange={(e) => setParams((c) => ({ ...c, role: e.target.value, page: 1 }))}>
            <option value="">Kõik rollid</option>
            {Object.values(Roles).map((role) => (
              <option key={role} value={role}>
                {roleLabels[role]}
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
      {!result && loading && <Loading text="Laen kasutajaid…" />}

      {result && (
        <div className={loading ? 'table-scroll card is-loading' : 'table-scroll card'}>
          <table className="table table--wide">
            <thead>
              <tr>
                <th scope="col">Nimi</th>
                <th scope="col">E-post</th>
                <th scope="col">Telefon</th>
                <th scope="col" className="table__num">
                  Kuulutusi
                </th>
                <th scope="col">Liitus</th>
                <th scope="col">Roll</th>
              </tr>
            </thead>
            <tbody>
              {result.items.length === 0 && (
                <tr>
                  <td colSpan={6} className="muted">
                    Ühtegi kasutajat ei leitud.
                  </td>
                </tr>
              )}
              {result.items.map((user) => (
                <tr key={user.id}>
                  <th scope="row">{user.fullName}</th>
                  <td>{user.email}</td>
                  <td>{user.phone ?? '–'}</td>
                  <td className="table__num">{user.activeListingCount}</td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td>
                    {user.id === me.id || user.role === Roles.Service ? (
                      // Enda rolli ei saa muuta (admin ei tohi end välja lukustada), teenusekonto rolli samuti mitte.
                      <span title={user.id === me.id ? 'Enda rolli ei saa muuta' : 'Teenusekonto rolli ei saa muuta'}>
                        {roleLabels[user.role]}
                      </span>
                    ) : (
                      <select
                        aria-label={`${user.fullName} roll`}
                        value={user.role}
                        onChange={(e) => handleRoleChange(user, e.target.value)}
                      >
                        {ASSIGNABLE_ROLES.map((role) => (
                          <option key={role} value={role}>
                            {roleLabels[role]}
                          </option>
                        ))}
                      </select>
                    )}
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
