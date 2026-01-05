'use client'

import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

interface MealTime {
  id: string
  hour: number
  minute: number
}

interface WaterIntake {
  id: string
  date: string
  amountMl: number
  time?: string
  mealTimeId?: string
  mealTime?: MealTime
  notes?: string
}

const DAILY_GOAL_ML = 4000 // 4L
const MEAL_WATER_ML = 500 // 500ml before each meal

export default function WaterTracker() {
  const [todayIntakes, setTodayIntakes] = useState<WaterIntake[]>([])
  const [mealTimes, setMealTimes] = useState<MealTime[]>([])
  const [amount, setAmount] = useState<string>('500')
  const [selectedMealTimeId, setSelectedMealTimeId] = useState<string>('')
  const [notes, setNotes] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [weeklyData, setWeeklyData] = useState<any[]>([])

  useEffect(() => {
    fetchMealTimes()
    fetchTodayWater()
    fetchWeeklyData()
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const fetchMealTimes = async () => {
    try {
      const res = await fetch('/api/meal-times')
      const data = await res.json()
      // Ensure data is an array before sorting
      const mealTimesArray = Array.isArray(data) ? data : []
      setMealTimes(mealTimesArray.sort((a: MealTime, b: MealTime) => 
        a.hour * 60 + a.minute - (b.hour * 60 + b.minute)
      ))
    } catch (error) {
      console.error('Error fetching meal times:', error)
    }
  }

  const fetchTodayWater = async () => {
    try {
      const today = formatDate(new Date())
      const res = await fetch(`/api/water?date=${today}`)
      const data = await res.json()
      // Ensure data is an array
      const intakesArray = Array.isArray(data) ? data : []
      setTodayIntakes(intakesArray)
    } catch (error) {
      console.error('Error fetching water intake:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchWeeklyData = async () => {
    try {
      const endDate = new Date()
      const startDate = new Date()
      startDate.setDate(endDate.getDate() - 6) // Last 7 days
      
      const res = await fetch(
        `/api/water?startDate=${formatDate(startDate)}&endDate=${formatDate(endDate)}`
      )
      const data = await res.json()
      
      // Ensure data is an array
      const intakesArray = Array.isArray(data) ? data : []
      
      // Group by date and sum amounts
      const grouped: Record<string, number> = {}
      intakesArray.forEach((intake: WaterIntake) => {
        if (!grouped[intake.date]) {
          grouped[intake.date] = 0
        }
        grouped[intake.date] += intake.amountMl
      })
      
      // Create chart data for last 7 days
      const chartData = []
      for (let i = 6; i >= 0; i--) {
        const date = new Date()
        date.setDate(date.getDate() - i)
        const dateStr = formatDate(date)
        const total = grouped[dateStr] || 0
        chartData.push({
          date: formatDateDisplay(date),
          total: total,
          goal: DAILY_GOAL_ML,
        })
      }
      
      setWeeklyData(chartData)
    } catch (error) {
      console.error('Error fetching weekly data:', error)
    }
  }

  const formatDate = (date: Date): string => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const formatDateDisplay = (date: Date): string => {
    const month = date.getMonth() + 1
    const day = date.getDate()
    return `${month}/${day}`
  }

  const formatTime = (hour: number, minute: number): string => {
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount || parseFloat(amount) <= 0) {
      alert('Please enter a valid amount')
      return
    }

    setSubmitting(true)
    try {
      const now = new Date()
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      
      const res = await fetch('/api/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: formatDate(new Date()),
          amountMl: parseInt(amount),
          time: timeStr,
          mealTimeId: selectedMealTimeId || null,
          notes: notes || null,
        }),
      })

      if (!res.ok) {
        throw new Error('Failed to save water intake')
      }

      setAmount('500')
      setSelectedMealTimeId('')
      setNotes('')
      await fetchTodayWater()
      await fetchWeeklyData()
      alert('Water intake recorded!')
    } catch (error) {
      console.error('Error saving water intake:', error)
      alert('Failed to save water intake')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this water intake entry?')) return
    
    try {
      const res = await fetch(`/api/water?id=${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete')
      await fetchTodayWater()
      await fetchWeeklyData()
    } catch (error) {
      console.error('Error deleting water intake:', error)
      alert('Failed to delete entry')
    }
  }

  const totalToday = todayIntakes.reduce((sum, intake) => sum + intake.amountMl, 0)
  const remaining = Math.max(0, DAILY_GOAL_ML - totalToday)
  const percentage = Math.min(100, (totalToday / DAILY_GOAL_ML) * 100)

  // Get meal times that need water (30 mins before)
  const getMealWaterReminders = () => {
    const now = new Date()
    const currentMinutes = now.getHours() * 60 + now.getMinutes()
    
    return mealTimes
      .map(mealTime => {
        const mealMinutes = mealTime.hour * 60 + mealTime.minute
        const reminderMinutes = mealMinutes - 30 // 30 mins before meal
        const reminderTime = new Date()
        reminderTime.setHours(Math.floor(reminderMinutes / 60), reminderMinutes % 60, 0, 0)
        
        // Check if water was already consumed before this meal today
        const waterBeforeMeal = todayIntakes.some(
          intake => intake.mealTimeId === mealTime.id
        )
        
        return {
          mealTime,
          reminderTime,
          reminderMinutes,
          waterBeforeMeal,
          isUpcoming: reminderMinutes > currentMinutes && reminderMinutes < currentMinutes + 60,
        }
      })
      .filter(item => !item.waterBeforeMeal)
      .sort((a, b) => a.reminderMinutes - b.reminderMinutes)
  }

  const reminders = getMealWaterReminders()

  if (loading) {
    return <div className="card">Loading water tracker...</div>
  }

  return (
    <div className="card">
      <h2 style={{ marginTop: 0, marginBottom: '1.5rem' }}>Water Tracker</h2>
      
      {/* Daily Progress */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.5rem',
        }}>
          <div>
            <div style={{ fontSize: '0.875rem', color: '#666' }}>Today's Progress</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#0070f3' }}>
              {totalToday.toLocaleString()} ml / {DAILY_GOAL_ML.toLocaleString()} ml
            </div>
          </div>
          <div style={{
            fontSize: '1.25rem',
            fontWeight: 'bold',
            color: percentage >= 100 ? '#28a745' : '#666',
          }}>
            {percentage.toFixed(0)}%
          </div>
        </div>
        <div style={{
          width: '100%',
          height: '24px',
          backgroundColor: '#e0e0e0',
          borderRadius: '12px',
          overflow: 'hidden',
        }}>
          <div style={{
            width: `${percentage}%`,
            height: '100%',
            backgroundColor: percentage >= 100 ? '#28a745' : '#0070f3',
            transition: 'width 0.3s ease',
          }} />
        </div>
        {remaining > 0 && (
          <div style={{ fontSize: '0.875rem', color: '#666', marginTop: '0.5rem' }}>
            {remaining.toLocaleString()} ml remaining to reach your daily goal
          </div>
        )}
        {percentage >= 100 && (
          <div style={{ fontSize: '0.875rem', color: '#28a745', marginTop: '0.5rem', fontWeight: '500' }}>
            🎉 Great job! You've reached your daily goal!
          </div>
        )}
      </div>

      {/* Add Water Intake Form */}
      <form onSubmit={handleSubmit} style={{ marginBottom: '1.5rem' }}>
        <div style={{
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          gap: '1rem',
          alignItems: isMobile ? 'stretch' : 'flex-end',
        }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
              Amount (ml)
            </label>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="500"
              required
              style={{ width: '100%' }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
              Before Meal (optional)
            </label>
            <select
              value={selectedMealTimeId}
              onChange={(e) => setSelectedMealTimeId(e.target.value)}
              style={{ width: '100%' }}
            >
              <option value="">None</option>
              {mealTimes.map(mt => (
                <option key={mt.id} value={mt.id}>
                  {formatTime(mt.hour, mt.minute)}
                </option>
              ))}
            </select>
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
            {submitting ? 'Saving...' : 'Add Water'}
          </button>
        </div>
      </form>

      {/* Quick Add Buttons */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ fontSize: '0.875rem', color: '#666', marginBottom: '0.5rem' }}>
          Quick Add:
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setAmount('500')}
            className="btn-small"
            style={{ backgroundColor: '#6c757d' }}
          >
            500ml
          </button>
          <button
            type="button"
            onClick={() => setAmount('1000')}
            className="btn-small"
            style={{ backgroundColor: '#6c757d' }}
          >
            1L
          </button>
          <button
            type="button"
            onClick={() => setAmount('1500')}
            className="btn-small"
            style={{ backgroundColor: '#6c757d' }}
          >
            1.5L
          </button>
        </div>
      </div>

      {/* Meal Reminders */}
      {reminders.length > 0 && (
        <div style={{
          marginBottom: '1.5rem',
          padding: '1rem',
          backgroundColor: '#fff3cd',
          borderRadius: '8px',
          border: '1px solid #ffc107',
        }}>
          <div style={{ fontWeight: '500', marginBottom: '0.5rem' }}>
            💧 Water Reminders (500ml 30 mins before meals)
          </div>
          {reminders.map((reminder, idx) => (
            <div key={idx} style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>
              {formatTime(reminder.mealTime.hour, reminder.mealTime.minute)} - 
              Drink 500ml by {formatTime(
                Math.floor(reminder.reminderMinutes / 60),
                reminder.reminderMinutes % 60
              )}
              {reminder.isUpcoming && <span style={{ color: '#dc3545', fontWeight: '500' }}> (Upcoming!)</span>}
            </div>
          ))}
        </div>
      )}

      {/* Today's Entries */}
      {todayIntakes.length > 0 && (
        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Today's Entries</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {todayIntakes.map(intake => (
              <div
                key={intake.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.75rem',
                  backgroundColor: '#f9f9f9',
                  borderRadius: '4px',
                }}
              >
                <div>
                  <div style={{ fontWeight: '500' }}>
                    {intake.amountMl} ml
                    {intake.mealTime && (
                      <span style={{ color: '#666', fontSize: '0.875rem', marginLeft: '0.5rem' }}>
                        (before {formatTime(intake.mealTime.hour, intake.mealTime.minute)})
                      </span>
                    )}
                  </div>
                  {intake.time && (
                    <div style={{ fontSize: '0.75rem', color: '#999' }}>
                      at {intake.time}
                    </div>
                  )}
                  {intake.notes && (
                    <div style={{ fontSize: '0.75rem', color: '#666', fontStyle: 'italic' }}>
                      {intake.notes}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => handleDelete(intake.id)}
                  className="btn-danger btn-small"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Weekly Chart */}
      {weeklyData.length > 0 && (
        <div style={{ width: '100%', height: isMobile ? '250px' : '300px' }}>
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Weekly Progress (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: isMobile ? 10 : 12 }}
              />
              <YAxis 
                tick={{ fontSize: isMobile ? 10 : 12 }}
                label={{ value: 'Water (ml)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                formatter={(value: number | undefined) => value !== undefined ? [`${value.toLocaleString()} ml`, 'Water'] : ['0 ml', 'Water']}
                labelStyle={{ color: '#333' }}
              />
              <Bar dataKey="total" name="Water Intake">
                {weeklyData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.total >= DAILY_GOAL_ML ? '#28a745' : '#0070f3'} 
                  />
                ))}
              </Bar>
              <Bar dataKey="goal" name="Daily Goal" fill="#e0e0e0" opacity={0.3} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

