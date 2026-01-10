'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import CalendarWeek from '@/components/CalendarWeek'
import WeightTracker from '@/components/WeightTracker'
import WaterTracker from '@/components/WaterTracker'

export default function Home() {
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
        <h1 style={{ margin: 0 }}>Herbalife Meal Planner</h1>
        <div style={{
          display: 'flex',
          gap: '0.5rem',
          flexWrap: 'wrap',
          width: isMobile ? '100%' : 'auto',
        }}>
          <button
            onClick={() => router.push('/products')}
            style={{ flex: isMobile ? '1' : 'none', minWidth: isMobile ? '0' : 'auto' }}
          >
            Products
          </button>
          <button
            onClick={() => router.push('/recipes')}
            style={{ flex: isMobile ? '1' : 'none', minWidth: isMobile ? '0' : 'auto' }}
          >
            Recipes
          </button>
          <button
            onClick={() => router.push('/meal-times')}
            style={{ flex: isMobile ? '1' : 'none', minWidth: isMobile ? '0' : 'auto' }}
          >
            Meal Times
          </button>
          <button
            onClick={() => router.push('/meals')}
            style={{ flex: isMobile ? '1' : 'none', minWidth: isMobile ? '0' : 'auto' }}
          >
            Meals
          </button>
          <button
            onClick={() => router.push('/shopping-list')}
            style={{ flex: isMobile ? '1' : 'none', minWidth: isMobile ? '0' : 'auto' }}
          >
            Shopping List
          </button>
        </div>
      </header>
      
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
        gap: '1.5rem',
        marginBottom: '2rem',
      }}>
        <WeightTracker />
        <WaterTracker />
      </div>
      
      <CalendarWeek />
    </div>
  )
}

