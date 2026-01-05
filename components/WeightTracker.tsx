'use client'

import { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

interface WeightEntry {
  id: string
  date: string
  weightKg: number
  notes?: string
}

export default function WeightTracker() {
  const [weights, setWeights] = useState<WeightEntry[]>([])
  const [todayWeight, setTodayWeight] = useState<string>('')
  const [notes, setNotes] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    fetchWeights()
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const fetchWeights = async () => {
    try {
      // Get last 30 days of data
      const endDate = new Date()
      const startDate = new Date()
      startDate.setDate(endDate.getDate() - 30)
      
      const startDateStr = formatDate(startDate)
      const endDateStr = formatDate(endDate)
      
      const res = await fetch(`/api/weight?startDate=${startDateStr}&endDate=${endDateStr}`)
      const data = await res.json()
      // Ensure data is an array
      const weightsArray = Array.isArray(data) ? data : []
      setWeights(weightsArray)
      
      // Check if today's weight exists
      const today = formatDate(new Date())
      const todayEntry = weightsArray.find((w: WeightEntry) => w.date === today)
      if (todayEntry) {
        setTodayWeight(todayEntry.weightKg.toString())
        setNotes(todayEntry.notes || '')
      }
    } catch (error) {
      console.error('Error fetching weights:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (date: Date): string => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const formatDateDisplay = (dateStr: string): string => {
    const date = new Date(dateStr + 'T00:00:00')
    const month = date.getMonth() + 1
    const day = date.getDate()
    return `${month}/${day}`
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!todayWeight || parseFloat(todayWeight) <= 0) {
      alert('Please enter a valid weight')
      return
    }

    setSubmitting(true)
    try {
      const today = formatDate(new Date())
      const res = await fetch('/api/weight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: today,
          weightKg: parseFloat(todayWeight),
          notes: notes || null,
        }),
      })

      if (!res.ok) {
        throw new Error('Failed to save weight')
      }

      await fetchWeights()
      alert('Weight saved successfully!')
    } catch (error) {
      console.error('Error saving weight:', error)
      alert('Failed to save weight')
    } finally {
      setSubmitting(false)
    }
  }

  const chartData = weights.map((w) => ({
    date: formatDateDisplay(w.date),
    weight: w.weightKg,
  }))

  const latestWeight = weights.length > 0 ? weights[weights.length - 1] : null
  const previousWeight = weights.length > 1 ? weights[weights.length - 2] : null
  const weightChange = latestWeight && previousWeight 
    ? (latestWeight.weightKg - previousWeight.weightKg).toFixed(2)
    : null

  if (loading) {
    return <div className="card">Loading weight data...</div>
  }

  return (
    <div className="card">
      <h2 style={{ marginTop: 0, marginBottom: '1.5rem' }}>Weight Tracker</h2>
      
      <form onSubmit={handleSubmit} style={{ marginBottom: '1.5rem' }}>
        <div style={{
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          gap: '1rem',
          alignItems: isMobile ? 'stretch' : 'flex-end',
        }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
              Today's Weight (kg)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={todayWeight}
              onChange={(e) => setTodayWeight(e.target.value)}
              placeholder="Enter weight"
              required
              style={{ width: '100%' }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
              Notes (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes"
              style={{ width: '100%' }}
            />
          </div>
          <button type="submit" disabled={submitting} style={{ minWidth: isMobile ? '100%' : '120px' }}>
            {submitting ? 'Saving...' : 'Save Weight'}
          </button>
        </div>
      </form>

      {latestWeight && (
        <div style={{
          display: 'flex',
          gap: '1rem',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
        }}>
          <div style={{
            padding: '1rem',
            backgroundColor: '#f0f8ff',
            borderRadius: '8px',
            flex: 1,
            minWidth: '150px',
          }}>
            <div style={{ fontSize: '0.875rem', color: '#666', marginBottom: '0.25rem' }}>
              Current Weight
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#0070f3' }}>
              {latestWeight.weightKg.toFixed(1)} kg
            </div>
          </div>
          {weightChange && (
            <div style={{
              padding: '1rem',
              backgroundColor: parseFloat(weightChange) < 0 ? '#e8f5e9' : '#fff3e0',
              borderRadius: '8px',
              flex: 1,
              minWidth: '150px',
            }}>
              <div style={{ fontSize: '0.875rem', color: '#666', marginBottom: '0.25rem' }}>
                Change from Last
              </div>
              <div style={{
                fontSize: '1.5rem',
                fontWeight: 'bold',
                color: parseFloat(weightChange) < 0 ? '#28a745' : '#ff9800',
              }}>
                {parseFloat(weightChange) > 0 ? '+' : ''}{weightChange} kg
              </div>
            </div>
          )}
        </div>
      )}

      {chartData.length > 0 ? (
        <div style={{ width: '100%', height: isMobile ? '250px' : '300px' }}>
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Weight Progress (Last 30 Days)</h3>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: isMobile ? 10 : 12 }}
                interval={isMobile ? 2 : 0}
              />
              <YAxis 
                tick={{ fontSize: isMobile ? 10 : 12 }}
                label={{ value: 'Weight (kg)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                formatter={(value: number | undefined) => value !== undefined ? [`${value.toFixed(1)} kg`, 'Weight'] : ['0 kg', 'Weight']}
                labelStyle={{ color: '#333' }}
              />
              <Line 
                type="monotone" 
                dataKey="weight" 
                stroke="#0070f3" 
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#999' }}>
          No weight data yet. Start tracking by entering your weight above!
        </div>
      )}
    </div>
  )
}

