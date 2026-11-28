import { Component } from 'react'
import { Link } from 'react-router'

/**
 * Püüab kinni vead, mis tekivad komponentide renderdamisel, et kogu leht ei jääks valgeks.
 * Reacti veapiir (error boundary) peab olema klassikomponent: funktsioonikomponendil
 * pole getDerivedStateFromError'i analoogi. Layout annab võtmeks lehe aadressi,
 * nii et teisele lehele minnes alustatakse puhtalt.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    // Arendajale konsooli; kasutajale näidatakse ainult lihtsat teadet.
    console.error('Lehe kuvamisel tekkis viga:', error, info.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <section className="hero">
        <h1>Midagi läks valesti</h1>
        <p>Lehe kuvamisel tekkis ootamatu viga. Proovi lehte uuesti laadida.</p>
        <div className="hero__actions">
          <button type="button" className="button" onClick={() => window.location.reload()}>
            Laadi leht uuesti
          </button>
          <Link to="/">Avalehele</Link>
        </div>
      </section>
    )
  }
}
