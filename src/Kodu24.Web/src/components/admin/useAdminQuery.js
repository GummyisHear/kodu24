import { useEffect, useState } from 'react'

/**
 * Laeb andmed, kui päring (params) muutub, ja annab { result, error, loading, reload }.
 * Sama muster mis ListingsPage'il: vastus hoitakse koos võtmega, millele see kuulub,
 * ja "loading" tähendab, et praeguse päringu vastust veel pole.
 * reload() laeb sama päringu uuesti (nt pärast kustutamist).
 */
export function useAdminQuery(load, params) {
  const [version, setVersion] = useState(0)
  const key = JSON.stringify(params) + '#' + version
  const [response, setResponse] = useState({ key: null, result: null, error: '' })

  useEffect(() => {
    let cancelled = false
    load(JSON.parse(key.slice(0, key.lastIndexOf('#'))))
      .then((data) => !cancelled && setResponse({ key, result: data, error: '' }))
      .catch((err) => {
        if (cancelled) return
        const message = Object.values(err.fieldErrors ?? {})[0] ?? err.message
        setResponse((current) => ({ key, result: current.result, error: message }))
      })
    return () => {
      cancelled = true
    }
  }, [load, key])

  return {
    result: response.result,
    error: response.key === key ? response.error : '',
    loading: response.key !== key,
    reload: () => setVersion((v) => v + 1),
  }
}
