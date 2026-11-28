import { apiFetch } from './client.js'

/** Kõik linnaosad: [{ id, name }]. */
export const getDistricts = () => apiFetch('/api/districts')

/**
 * Linnaosade hinnastatistika (avalik): GET /api/districts/stats.
 * [{ districtId, districtName, listingCount, averagePrice, averagePricePerM2 }], kalleimad eespool;
 * linnaosal, kus kuulutusi pole, on keskmised null.
 */
export const getDistrictStats = () => apiFetch('/api/districts/stats')
