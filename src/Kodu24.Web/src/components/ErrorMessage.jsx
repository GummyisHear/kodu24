/**
 * Veateade ühtses kujus. onRetry olemasolul on nupp "Proovi uuesti"
 * (nt kui API ei vastanud ja kasutaja tahab andmeid uuesti laadida).
 */
export default function ErrorMessage({ message, onRetry }) {
  if (!message) return null
  return (
    <div className="alert alert--block" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="button button--secondary alert__retry" onClick={onRetry}>
          Proovi uuesti
        </button>
      )}
    </div>
  )
}
