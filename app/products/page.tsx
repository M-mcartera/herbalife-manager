'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import ProductsTab from '@/components/ProductsTab'

export default function ProductsPage() {
  const router = useRouter()
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  return (
    <div className="container">
      <header style={{
        marginBottom: '2rem',
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        justifyContent: 'space-between',
        alignItems: isMobile ? 'stretch' : 'center',
        gap: '1rem',
      }}>
        <h1 style={{ margin: 0 }}>Products</h1>
        <button onClick={() => router.push('/')} style={{ width: isMobile ? '100%' : 'auto' }}>
          Back to Calendar
        </button>
      </header>
      <ProductsTab />
    </div>
  )
}
