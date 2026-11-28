/**
 * Laadimise näidik: keerlev ring + tekst. Ekraanilugeja loeb teksti ette (role="status").
 * Näide: <Loading text="Laen kuulutusi…" />
 */
export default function Loading({ text = 'Laen…' }) {
  return (
    <div className="loading" role="status">
      <span className="loading__spinner" aria-hidden="true" />
      <span>{text}</span>
    </div>
  )
}
