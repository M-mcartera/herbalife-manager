'use client'

import { useState, useEffect } from 'react'

interface MealTime {
  id: string
  hour: number
  minute: number
}

export default function MealTimesTab() {
  const [mealTimes, setMealTimes] = useState<MealTime[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingMealTime, setEditingMealTime] = useState<MealTime | null>(null)
  const [formData, setFormData] = useState({
    hour: 8,
    minute: 0,
  })

  useEffect(() => {
    fetchMealTimes()
  }, [])

  const fetchMealTimes = async () => {
    try {
      const res = await fetch('/api/meal-times')
      const data = await res.json()
      setMealTimes(data)
    } catch (error) {
      console.error('Error fetching meal times:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingMealTime) {
        await fetch(`/api/meal-times/${editingMealTime.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        })
      } else {
        await fetch('/api/meal-times', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        })
      }
      fetchMealTimes()
      resetForm()
    } catch (error) {
      console.error('Error saving meal time:', error)
    }
  }

  const handleEdit = (mealTime: MealTime) => {
    setEditingMealTime(mealTime)
    setFormData({
      hour: mealTime.hour,
      minute: mealTime.minute,
    })
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this meal time?')) return

    try {
      await fetch(`/api/meal-times/${id}`, { method: 'DELETE' })
      fetchMealTimes()
    } catch (error) {
      console.error('Error deleting meal time:', error)
    }
  }

  const resetForm = () => {
    setFormData({ hour: 8, minute: 0 })
    setEditingMealTime(null)
    setShowForm(false)
  }

  const formatTime = (hour: number, minute: number) => {
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  }

  if (loading) {
    return <div>Loading meal times...</div>
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2>Meal Times</h2>
        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'Add Meal Time'}
        </button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>
            {editingMealTime ? 'Edit Meal Time' : 'Add Meal Time'}
          </h3>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Hour (0-23)</label>
                <input
                  type="number"
                  value={formData.hour}
                  onChange={(e) => setFormData({ ...formData, hour: parseInt(e.target.value) || 0 })}
                  min="0"
                  max="23"
                  required
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Minute (0-59)</label>
                <input
                  type="number"
                  value={formData.minute}
                  onChange={(e) => setFormData({ ...formData, minute: parseInt(e.target.value) || 0 })}
                  min="0"
                  max="59"
                  required
                  style={{ width: '100%' }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit">{editingMealTime ? 'Update' : 'Create'}</button>
              <button type="button" onClick={resetForm} className="btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        {mealTimes.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#999', padding: '2rem' }}>
            No meal times yet. Add your first meal time above. You need at least 5 meal times for 5 meals per day.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #ddd' }}>
                <th style={{ padding: '0.75rem', textAlign: 'left' }}>Time</th>
                <th style={{ padding: '0.75rem', textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {mealTimes.map((mealTime) => (
                <tr key={mealTime.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '0.75rem' }}>{formatTime(mealTime.hour, mealTime.minute)}</td>
                  <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                    <button
                      onClick={() => handleEdit(mealTime)}
                      className="btn-small"
                      style={{ marginRight: '0.5rem' }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(mealTime.id)}
                      className="btn-small btn-danger"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

