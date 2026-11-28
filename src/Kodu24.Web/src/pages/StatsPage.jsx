import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getDistrictStats } from '../api/districts.js'
import ErrorMessage from '../components/ErrorMessage.jsx'
import Loading from '../components/Loading.jsx'
import { formatListingCount, formatPrice, formatPricePerM2 } from '../utils/format.js'

/** Link kuulutuste nimekirja: selle linnaosa kuulutused, soodsaim €/m² eespool. */
const districtListingsUrl = (districtId) => `/listings?district=${districtId}&sort=price_m2_asc`

/**
 * /stats: keskmine üürihind ruutmeetri kohta linnaosade kaupa (avalik leht).
 * Arvutab API (GET /api/districts/stats) ainult kehtivatest kuulutustest.
 */
export default function StatsPage() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0) // kasvab nupuga "Proovi uuesti"

  useEffect(() => {
    let cancelled = false
    getDistrictStats()
      .then((data) => !cancelled && setStats(data))
      .catch((err) => !cancelled && setError(err.message))
    return () => {
      cancelled = true
    }
  }, [attempt])

  function retry() {
    setError('')
    setAttempt((a) => a + 1)
  }

  if (error) return <ErrorMessage message={error} onRetry={retry} />
  if (!stats) return <Loading text="Laen statistikat…" />

  // API annab linnaosad juba kalleimast odavaimani; kuulutusteta linnaosad on lõpus.
  const withData = stats.filter((d) => d.averagePricePerM2 !== null)
  const totalListings = withData.reduce((sum, d) => sum + d.listingCount, 0)
  // Kogu linna keskmine: linnaosade keskmised kaalutud kuulutuste arvuga (= kõigi kuulutuste €/m² keskmine).
  const cityAverage =
    totalListings > 0 ? withData.reduce((sum, d) => sum + d.averagePricePerM2 * d.listingCount, 0) / totalListings : null
  const maxValue = Math.max(0, ...withData.map((d) => d.averagePricePerM2))

  return (
    <div className="stats">
      <h1>Statistika</h1>
      <p className="muted">Keskmine üürihind ruutmeetri kohta linnaosade kaupa. Arvesse lähevad kõik kehtivad kuulutused.</p>

      <div className="stat-tiles">
        <StatTile label="Keskmine €/m² Tallinnas" value={cityAverage === null ? '–' : formatPricePerM2(cityAverage)} />
        <StatTile label="Kehtivaid kuulutusi" value={totalListings} />
        {withData.length > 0 && (
          <>
            <StatTile
              label="Kalleim linnaosa"
              value={withData[0].districtName}
              detail={formatPricePerM2(withData[0].averagePricePerM2)}
            />
            <StatTile
              label="Soodsaim linnaosa"
              value={withData.at(-1).districtName}
              detail={formatPricePerM2(withData.at(-1).averagePricePerM2)}
            />
          </>
        )}
      </div>

      <section className="card stats__chart">
        <h2>Keskmine hind €/m²</h2>
        {withData.length === 0 ? (
          <p className="muted">Kehtivaid kuulutusi veel ei ole.</p>
        ) : (
          <ol className="bar-list" aria-label="Linnaosad keskmise ruutmeetri hinna järgi, kalleim eespool">
            {withData.map((d) => (
              <li key={d.districtId}>
                <Link
                  to={districtListingsUrl(d.districtId)}
                  className="bar-list__row"
                  title={`${d.districtName}: ${formatPricePerM2(d.averagePricePerM2)}, ${formatListingCount(d.listingCount)}`}
                >
                  <span className="bar-list__label">{d.districtName}</span>
                  <span className="bar-list__track">
                    <span className="bar-list__bar" style={{ width: `${(d.averagePricePerM2 / maxValue) * 100}%` }} />
                  </span>
                  <span className="bar-list__value">{formatPricePerM2(d.averagePricePerM2)}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
        <p className="field__hint">Vali linnaosa, et näha selle kuulutusi.</p>
      </section>

      <section className="card stats__table">
        <h2>Kõik linnaosad</h2>
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Linnaosa</th>
                <th scope="col" className="table__num">
                  Kuulutusi
                </th>
                <th scope="col" className="table__num">
                  Keskmine üür
                </th>
                <th scope="col" className="table__num">
                  Keskmine €/m²
                </th>
              </tr>
            </thead>
            <tbody>
              {stats.map((d) => (
                <tr key={d.districtId}>
                  <th scope="row">
                    {d.listingCount > 0 ? <Link to={districtListingsUrl(d.districtId)}>{d.districtName}</Link> : d.districtName}
                  </th>
                  <td className="table__num">{d.listingCount}</td>
                  <td className="table__num">{d.averagePrice === null ? '–' : formatPrice(d.averagePrice)}</td>
                  <td className="table__num">{d.averagePricePerM2 === null ? '–' : formatPricePerM2(d.averagePricePerM2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function StatTile({ label, value, detail }) {
  return (
    <div className="card stat-tile">
      <p className="stat-tile__label">{label}</p>
      <p className="stat-tile__value">{value}</p>
      {detail && <p className="muted stat-tile__detail">{detail}</p>}
    </div>
  )
}
