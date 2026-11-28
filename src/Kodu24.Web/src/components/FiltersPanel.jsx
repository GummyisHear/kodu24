import { useState } from 'react'

/** Filtrite nimed aadressiribal (vt ListingFilters). */
const FILTER_KEYS = ['q', 'minPrice', 'maxPrice', 'rooms', 'district']

/**
 * Kuulutuste ja kaardi lehe külgpaneel. Laial ekraanil on filtrid alati näha;
 * kitsal ekraanil (vt index.css) on need peidus nupu "Filtrid" taga, et tulemused
 * jääksid esimesele ekraanile. Nupul on näha, mitu filtrit on kasutusel.
 */
export default function FiltersPanel({ searchParams, children }) {
  const [open, setOpen] = useState(false)
  const activeCount = FILTER_KEYS.filter((key) => searchParams.get(key)).length

  return (
    <aside className={open ? 'filters-panel filters-panel--open' : 'filters-panel'}>
      <button
        type="button"
        className="button button--secondary filters-panel__toggle"
        aria-expanded={open}
        aria-controls="filters-panel-content"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? 'Peida filtrid' : 'Filtrid'}
        {activeCount > 0 && <span className="badge">{activeCount}</span>}
      </button>
      <div id="filters-panel-content" className="filters-panel__content">
        {children}
      </div>
    </aside>
  )
}
