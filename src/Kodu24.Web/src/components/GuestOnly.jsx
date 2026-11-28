import { Navigate } from 'react-router'
import { useAuth } from '../auth/useAuth.js'
import Loading from './Loading.jsx'

/** Sisselogimise ja registreerimise leht: sisselogitud kasutaja suunatakse avalehele. */
export default function GuestOnly({ children }) {
  const { user, loading } = useAuth()

  if (loading) return <Loading />
  if (user) return <Navigate to="/" replace />
  return children
}
