/**
 * Hallid kohatäitjad kuulutuste kaartide asemel, kuni esimene vastus tuleb.
 * Leht ei hüppa siis andmete saabumisel ja kasutaja näeb kohe, mis tuleb.
 */
export default function ListingGridSkeleton({ count = 6 }) {
  return (
    <div className="listing-grid" role="status">
      <span className="visually-hidden">Laen kuulutusi…</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="listing-card skeleton-card" aria-hidden="true">
          <div className="listing-card__image skeleton" />
          <div className="listing-card__body">
            <div className="skeleton skeleton--line skeleton--short" />
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line skeleton--medium" />
          </div>
        </div>
      ))}
    </div>
  )
}
