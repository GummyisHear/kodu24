import { apiFetch, toQueryString } from './client.js'

// Halduse otspunktid /api/admin/* (ainult admin, vt docs/rollid.md).

/** Portaali ülevaade: kasutajad rollide kaupa, kuulutused, päringud jm arvud. */
export const getAdminStats = () => apiFetch('/api/admin/stats')

/** Kasutajad: params { q, role, page, pageSize } → { items, page, pageSize, totalCount, totalPages }. */
export const getAdminUsers = (params = {}) => apiFetch('/api/admin/users' + toQueryString(params))

/** Rolli muutmine (Admin, Landlord, Seeker). Uus roll kehtib pärast kasutaja järgmist sisselogimist. */
export const changeUserRole = (id, role) => apiFetch(`/api/admin/users/${id}/role`, { method: 'PATCH', body: { role } })

/** Kõik kuulutused, ka kustutatud: params { q, status: active|deleted|all, page, pageSize }. */
export const getAdminListings = (params = {}) => apiFetch('/api/admin/listings' + toQueryString(params))

/** Taastab kustutatud kuulutuse (aegunud kuulutus saab 30 päeva juurde). */
export const restoreListing = (id) => apiFetch(`/api/admin/listings/${id}/restore`, { method: 'POST' })
