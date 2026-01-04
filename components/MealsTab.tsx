'use client'

import { useState, useEffect } from 'react'

interface MealTime {
  id: string
  hour: number
  minute: number
}

interface Recipe {
  id: string
  name: string
}

interface Product {
  id: string
  name: string
  unit: string
}

interface MealProduct {
  productId: string
  quantity: number
}

interface Meal {
  id: string
  date: string
  mealTimeId: string
  recipeId?: string
  products?: string // JSON string of MealProduct[]
  notes?: string
  eaten: boolean
  completionNotes?: string
  mealTime: MealTime
  recipe?: Recipe
}

export default function MealsTab() {
  const [meals, setMeals] = useState<Meal[]>([])
  const [mealTimes, setMealTimes] = useState<MealTime[]>([])
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date()
    return today.toISOString().split('T')[0]
  })
  const [showForm, setShowForm] = useState(false)
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null)
  const [formData, setFormData] = useState({
    date: selectedDate,
    mealTimeId: '',
    recipeId: '',
    products: [] as MealProduct[],
    notes: '',
    eaten: false,
    completionNotes: '',
  })
  const [mealType, setMealType] = useState<'recipe' | 'products'>('recipe')

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    if (selectedDate) {
      fetchMealsForDate(selectedDate)
    }
  }, [selectedDate])

  const fetchData = async () => {
    try {
      const [mealTimesRes, recipesRes, productsRes] = await Promise.all([
        fetch('/api/meal-times'),
        fetch('/api/recipes'),
        fetch('/api/products'),
      ])
      const [mealTimesData, recipesData, productsData] = await Promise.all([
        mealTimesRes.json(),
        recipesRes.json(),
        productsRes.json(),
      ])
      setMealTimes(mealTimesData)
      setRecipes(recipesData)
      setProducts(productsData)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchMealsForDate = async (date: string) => {
    try {
      const res = await fetch(`/api/meals?startDate=${date}&endDate=${date}`)
      const data = await res.json()
      setMeals(data)
    } catch (error) {
      console.error('Error fetching meals:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await fetch('/api/meals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          recipeId: mealType === 'recipe' ? (formData.recipeId || null) : null,
          products: mealType === 'products' && formData.products.length > 0 
            ? JSON.stringify(formData.products) 
            : null,
          notes: formData.notes || null,
          completionNotes: formData.completionNotes || null,
        }),
      })
      fetchMealsForDate(formData.date)
      resetForm()
    } catch (error) {
      console.error('Error saving meal:', error)
    }
  }

  const handleEdit = (meal: Meal) => {
    setEditingMeal(meal)
    const hasRecipe = !!meal.recipeId
    const hasProducts = !!meal.products
    setMealType(hasRecipe ? 'recipe' : 'products')
    
    let parsedProducts: MealProduct[] = []
    if (meal.products) {
      try {
        parsedProducts = JSON.parse(meal.products)
      } catch (e) {
        parsedProducts = []
      }
    }
    
    setFormData({
      date: meal.date,
      mealTimeId: meal.mealTimeId,
      recipeId: meal.recipeId || '',
      products: parsedProducts,
      notes: meal.notes || '',
      eaten: meal.eaten || false,
      completionNotes: meal.completionNotes || '',
    })
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this meal?')) return

    try {
      await fetch(`/api/meals/${id}`, { method: 'DELETE' })
      fetchMealsForDate(selectedDate)
    } catch (error) {
      console.error('Error deleting meal:', error)
    }
  }

  const resetForm = () => {
    setFormData({
      date: selectedDate,
      mealTimeId: '',
      recipeId: '',
      products: [],
      notes: '',
      eaten: false,
      completionNotes: '',
    })
    setMealType('recipe')
    setEditingMeal(null)
    setShowForm(false)
  }

  const addProduct = () => {
    setFormData({
      ...formData,
      products: [...formData.products, { productId: '', quantity: 1 }],
    })
  }

  const removeProduct = (index: number) => {
    setFormData({
      ...formData,
      products: formData.products.filter((_, i) => i !== index),
    })
  }

  const updateProduct = (index: number, field: 'productId' | 'quantity', value: string | number) => {
    const updated = [...formData.products]
    updated[index] = { ...updated[index], [field]: value }
    setFormData({ ...formData, products: updated })
  }

  const handleToggleEaten = async (meal: Meal) => {
    try {
      const updatedMeal = await fetch(`/api/meals/${meal.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eaten: !meal.eaten,
        }),
      })
      const data = await updatedMeal.json()
      fetchMealsForDate(selectedDate)
    } catch (error) {
      console.error('Error updating meal completion:', error)
    }
  }

  // Format date for display: "day / month name / year"
  const formatDateDisplay = (date: Date) => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ]
    const day = date.getDate()
    const month = months[date.getMonth()]
    const year = date.getFullYear()
    return `${day} / ${month} / ${year}`
  }

  const formatTime = (hour: number, minute: number) => {
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  }

  const getMealForTime = (mealTimeId: string) => {
    return meals.find((m) => m.mealTimeId === mealTimeId)
  }

  if (loading) {
    return <div>Loading meals...</div>
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2>Meals</h2>
        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'Add Meal'}
        </button>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem' }}>Select Date</label>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => {
            setSelectedDate(e.target.value)
            setFormData({ ...formData, date: e.target.value })
          }}
          style={{ width: '200px' }}
        />
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>
            {editingMeal ? 'Edit Meal' : 'Add Meal'}
          </h3>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem' }}>Date *</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
                style={{ width: '100%' }}
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem' }}>Meal Time *</label>
              <select
                value={formData.mealTimeId}
                onChange={(e) => setFormData({ ...formData, mealTimeId: e.target.value })}
                required
                style={{ width: '100%' }}
              >
                <option value="">Select meal time</option>
                {mealTimes.map((mt) => (
                  <option key={mt.id} value={mt.id}>
                    {formatTime(mt.hour, mt.minute)}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem' }}>Meal Type *</label>
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="mealType"
                    value="recipe"
                    checked={mealType === 'recipe'}
                    onChange={() => {
                      setMealType('recipe')
                      setFormData({ ...formData, products: [], recipeId: '' })
                    }}
                  />
                  Use Recipe
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="mealType"
                    value="products"
                    checked={mealType === 'products'}
                    onChange={() => {
                      setMealType('products')
                      setFormData({ ...formData, recipeId: '' })
                    }}
                  />
                  Choose Products Directly
                </label>
              </div>
            </div>

            {mealType === 'recipe' ? (
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Recipe *</label>
                <select
                  value={formData.recipeId}
                  onChange={(e) => setFormData({ ...formData, recipeId: e.target.value })}
                  required
                  style={{ width: '100%' }}
                >
                  <option value="">Select a recipe</option>
                  {recipes.map((recipe) => (
                    <option key={recipe.id} value={recipe.id}>
                      {recipe.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem' }}>
                  Products *
                  <button
                    type="button"
                    onClick={addProduct}
                    style={{
                      marginLeft: '0.5rem',
                      padding: '0.25rem 0.5rem',
                      fontSize: '0.875rem',
                    }}
                    className="btn-small"
                  >
                    + Add Product
                  </button>
                </label>
                {formData.products.length === 0 ? (
                  <div style={{ padding: '1rem', backgroundColor: '#f9f9f9', borderRadius: '4px', color: '#666' }}>
                    No products selected. Click &quot;+ Add Product&quot; to add products.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: '0.5rem' }}>
                    {formData.products.map((product, index) => (
                      <div
                        key={index}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '2fr 1fr auto',
                          gap: '0.5rem',
                          alignItems: 'center',
                          padding: '0.5rem',
                          backgroundColor: '#f9f9f9',
                          borderRadius: '4px',
                        }}
                      >
                        <select
                          value={product.productId}
                          onChange={(e) => updateProduct(index, 'productId', e.target.value)}
                          required
                          style={{ width: '100%' }}
                        >
                          <option value="">Select product</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.unit})
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="1"
                          value={product.quantity}
                          onChange={(e) => updateProduct(index, 'quantity', parseInt(e.target.value) || 1)}
                          required
                          style={{ width: '100%' }}
                          placeholder="Qty"
                        />
                        <button
                          type="button"
                          onClick={() => removeProduct(index)}
                          className="btn-small btn-danger"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem' }}>Notes</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                style={{ width: '100%', minHeight: '80px' }}
                placeholder="Recipe notes or general notes"
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="checkbox"
                  checked={formData.eaten}
                  onChange={(e) => setFormData({ ...formData, eaten: e.target.checked })}
                />
                Meal was eaten
              </label>
            </div>
            {!formData.eaten && (
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem' }}>
                  Why didn&apos;t you eat this meal?
                </label>
                <textarea
                  value={formData.completionNotes}
                  onChange={(e) => setFormData({ ...formData, completionNotes: e.target.value })}
                  style={{ width: '100%', minHeight: '60px' }}
                  placeholder="e.g., Not hungry, forgot, etc."
                />
              </div>
            )}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit">{editingMeal ? 'Update' : 'Create'}</button>
              <button type="button" onClick={resetForm} className="btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>
          Meals for {(() => {
            // Parse date string (YYYY-MM-DD) as local date to avoid timezone issues
            const [year, month, day] = selectedDate.split('-').map(Number)
            const date = new Date(year, month - 1, day)
            return formatDateDisplay(date)
          })()}
        </h3>
        {mealTimes.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#999', padding: '2rem' }}>
            No meal times configured. Please add meal times first.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {mealTimes.map((mealTime) => {
              const meal = getMealForTime(mealTime.id)
              return (
                <div
                  key={mealTime.id}
                  style={{
                    padding: '1rem',
                    border: '1px solid #eee',
                    borderRadius: '4px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: '500' }}>
                      {formatTime(mealTime.hour, mealTime.minute)}
                    </div>
                    {meal ? (
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          {meal.recipe ? (
                            <span
                              style={{
                                color: '#0070f3',
                                cursor: 'pointer',
                                textDecoration: 'underline',
                              }}
                              onClick={() => {
                                window.location.href = `/recipes?search=${encodeURIComponent(meal.recipe!.name)}`
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.color = '#0051cc'
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.color = '#0070f3'
                              }}
                            >
                              {meal.recipe.name}
                            </span>
                          ) : meal.products ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                              {(() => {
                                try {
                                  const mealProducts: MealProduct[] = JSON.parse(meal.products)
                                  return mealProducts.map((mp, idx) => {
                                    const product = products.find(p => p.id === mp.productId)
                                    return (
                                      <span key={idx} style={{ fontSize: '0.875rem' }}>
                                        {product?.name || 'Unknown'} ({mp.quantity} {product?.unit || 'pieces'})
                                      </span>
                                    )
                                  })
                                } catch {
                                  return <span>Invalid products data</span>
                                }
                              })()}
                            </div>
                          ) : (
                            <span>No recipe or products</span>
                          )}
                          {meal.eaten ? (
                            <span style={{ color: '#28a745', fontSize: '0.875rem' }}>✓ Eaten</span>
                          ) : (
                            <span style={{ color: '#dc3545', fontSize: '0.875rem' }}>✗ Not eaten</span>
                          )}
                        </div>
                        {meal.notes && (
                          <div style={{ fontSize: '0.875rem', color: '#666', marginTop: '0.25rem' }}>
                            {meal.notes}
                          </div>
                        )}
                        {meal.completionNotes && (
                          <div style={{ fontSize: '0.875rem', color: '#dc3545', marginTop: '0.25rem', fontStyle: 'italic' }}>
                            Note: {meal.completionNotes}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div style={{ color: '#999' }}>No meal scheduled</div>
                    )}
                  </div>
                  {meal && (
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <button
                        onClick={() => handleToggleEaten(meal)}
                        className="btn-small"
                        style={{
                          background: meal.eaten ? '#28a745' : '#6c757d',
                          marginRight: '0.5rem',
                        }}
                      >
                        {meal.eaten ? 'Mark Not Eaten' : 'Mark Eaten'}
                      </button>
                      <button
                        onClick={() => handleEdit(meal)}
                        className="btn-small"
                        style={{ marginRight: '0.5rem' }}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(meal.id)}
                        className="btn-small btn-danger"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

