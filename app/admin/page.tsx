'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import LoginForm from '@/components/LoginForm'
import AdminDashboard from '@/components/AdminDashboard'

export default function AdminPage() {
  const router = useRouter()
  const [authenticated, setAuthenticated] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/check')
      const data = await res.json()
      setAuthenticated(data.authenticated)
    } catch (error) {
      setAuthenticated(false)
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = () => {
    setAuthenticated(true)
  }

  const handleLogout = () => {
    setAuthenticated(false)
  }

  if (loading) {
    return (
      <div className="container">
        <div>Loading...</div>
      </div>
    )
  }

  if (!authenticated) {
    return (
      <div className="container">
        <LoginForm onLogin={handleLogin} />
      </div>
    )
  }

  return (
    <div className="container">
      <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Admin Dashboard</h1>
        <div>
          <button onClick={() => router.push('/')} style={{ marginRight: '0.5rem' }}>
            Home
          </button>
          <button
            onClick={async () => {
              await fetch('/api/auth/login', { method: 'DELETE' })
              handleLogout()
            }}
            className="btn-secondary"
          >
            Logout
          </button>
        </div>
      </header>
      <AdminDashboard />
    </div>
  )
}

