import { Navigate, Outlet } from 'react-router-dom'

export function PartnerLayout() {
  const auth = localStorage.getItem('partnerAuth')

  if (!auth) {
    return <Navigate to="/partner/login" replace />
  }

  return <Outlet />
}
