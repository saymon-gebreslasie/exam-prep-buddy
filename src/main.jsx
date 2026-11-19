import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { AuthProvider } from './auth/AuthContext'
import './tailwind.css'
import './styles.css'

// The admin screen is only downloaded when someone opens /admin.
const AdminPage = lazy(() => import('./pages/AdminPage'))
const onAdminPath = window.location.pathname.replace(/\/+$/, '') === '/admin'

createRoot(document.getElementById('root')).render(
  <AuthProvider>{onAdminPath ? <Suspense fallback={null}><AdminPage /></Suspense> : <App />}</AuthProvider>,
)
