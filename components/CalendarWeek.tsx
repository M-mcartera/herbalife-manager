'use client'

import { useEffect, useState } from 'react'

interface MealTime {
  id: string
  hour: number
  minute: number
}

interface Recipe {
  id: string
  name: string
  description?: string
  products?: string // JSON string of RecipeProduct[]
}

interface RecipeProduct {
  productId: string
  quantity: number
}

interface Product {
  id: string
  name: string
  unit: string
  kcalPer100g?: number | null
  proteinPer100g?: number | null
  fatPer100g?: number | null
  carbsPer100g?: number | null
  sugarPer100g?: number | null
  saltPer100g?: number | null
}

interface NutritionInfo {
  kcal: number
  protein: number
  fat: number
  carbs: number
  sugar: number
  salt: number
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

interface WeekData {
  dates: Date[]
  meals: Meal[]
  label: string
  isCurrent: boolean
}

export default function CalendarWeek() {
  const [allMeals, setAllMeals] = useState<Meal[]>([])
  const [mealTimes, setMealTimes] = useState<MealTime[]>([])
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [weeks, setWeeks] = useState<WeekData[]>([])
  const [expandedWeeks, setExpandedWeeks] = useState<Set<string>>(new Set(['current']))
  const [customWeekDate, setCustomWeekDate] = useState<string>('')
  const [showCustomWeek, setShowCustomWeek] = useState(false)
  const [loading, setLoading] = useState(true)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    fetchInitialData()
  }, [])

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const fetchInitialData = async () => {
    setLoading(true)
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
      // Ensure data is an array to prevent client-side crashes
      setMealTimes(Array.isArray(mealTimesData) ? mealTimesData : [])
      setRecipes(Array.isArray(recipesData) ? recipesData : [])
      setProducts(Array.isArray(productsData) ? productsData : [])
      loadWeeks()
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadWeeks = async () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    // Calculate Monday of current week
    const dayOfWeek = today.getDay()
    const currentMonday = new Date(today)
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1
    currentMonday.setDate(today.getDate() - daysToMonday)
    
    // Previous week (Monday to Sunday)
    const prevMonday = new Date(currentMonday)
    prevMonday.setDate(currentMonday.getDate() - 7)
    const prevWeek = generateWeekDates(prevMonday)
    
    // Current week (Monday to Sunday - full week)
    const currentWeek = generateWeekDates(currentMonday)
    
    // Next week (Monday to Sunday)
    const nextMonday = new Date(currentMonday)
    nextMonday.setDate(currentMonday.getDate() + 7)
    const nextWeek = generateWeekDates(nextMonday)
    
    // Fetch meals for all weeks
    const allDates = [...prevWeek.dates, ...currentWeek.dates, ...nextWeek.dates]
    if (allDates.length > 0) {
      const startDate = formatDateToLocalString(allDates[0])
      const endDate = formatDateToLocalString(allDates[allDates.length - 1])
      
      const mealsRes = await fetch(`/api/meals?startDate=${startDate}&endDate=${endDate}`)
      if (!mealsRes.ok) {
        console.error('Error fetching meals:', mealsRes.status, mealsRes.statusText)
        setAllMeals([])
        setWeeks([
          {
            dates: prevWeek.dates,
            meals: [],
            label: `Previous Week (${formatWeekRange(prevWeek.dates)})`,
            isCurrent: false,
          },
          {
            dates: currentWeek.dates,
            meals: [],
            label: `Current Week (${formatWeekRange(currentWeek.dates)})`,
            isCurrent: true,
          },
          {
            dates: nextWeek.dates,
            meals: [],
            label: `Next Week (${formatWeekRange(nextWeek.dates)})`,
            isCurrent: false,
          },
        ])
        return
      }
      const mealsData = await mealsRes.json()
      // Ensure mealsData is an array
      const mealsArray = Array.isArray(mealsData) ? mealsData : []
      setAllMeals(mealsArray)
      
      setWeeks([
        {
          dates: prevWeek.dates,
          meals: mealsArray.filter((m: Meal) => 
            prevWeek.dates.some(d => formatDateToLocalString(d) === m.date)
          ),
          label: `Previous Week (${formatWeekRange(prevWeek.dates)})`,
          isCurrent: false,
        },
        {
          dates: currentWeek.dates,
          meals: mealsArray.filter((m: Meal) => 
            currentWeek.dates.some(d => formatDateToLocalString(d) === m.date)
          ),
          label: `Current Week (${formatWeekRange(currentWeek.dates)})`,
          isCurrent: true,
        },
        {
          dates: nextWeek.dates,
          meals: mealsArray.filter((m: Meal) => 
            nextWeek.dates.some(d => formatDateToLocalString(d) === m.date)
          ),
          label: `Next Week (${formatWeekRange(nextWeek.dates)})`,
          isCurrent: false,
        },
      ])
    }
  }

  const generateWeekDates = (monday: Date, maxDate?: Date): { dates: Date[] } => {
    const dates: Date[] = []
    for (let i = 0; i < 7; i++) {
      const date = new Date(monday)
      date.setDate(monday.getDate() + i)
      if (maxDate && date > maxDate) {
        break
      }
      dates.push(date)
    }
    return { dates }
  }

  const formatWeekRange = (dates: Date[]): string => {
    if (dates.length === 0) return ''
    const first = dates[0]
    const last = dates[dates.length - 1]
    return `${first.getDate()} ${getMonthName(first)} - ${last.getDate()} ${getMonthName(last)}`
  }

  const handleCustomWeek = async () => {
    if (!customWeekDate) return
    
    const selectedDate = new Date(customWeekDate + 'T00:00:00')
    const dayOfWeek = selectedDate.getDay()
    const monday = new Date(selectedDate)
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1
    monday.setDate(selectedDate.getDate() - daysToMonday)
    
    const customWeek = generateWeekDates(monday)
    
    const startDate = formatDateToLocalString(customWeek.dates[0])
    const endDate = formatDateToLocalString(customWeek.dates[customWeek.dates.length - 1])
    
    const mealsRes = await fetch(`/api/meals?startDate=${startDate}&endDate=${endDate}`)
    if (!mealsRes.ok) {
      console.error('Error fetching meals for custom week:', mealsRes.status, mealsRes.statusText)
      return
    }
    const mealsData = await mealsRes.json()
    // Ensure mealsData is an array
    const mealsArray = Array.isArray(mealsData) ? mealsData : []
    
    const customWeekData: WeekData = {
      dates: customWeek.dates,
      meals: mealsArray,
      label: `Custom Week (${formatWeekRange(customWeek.dates)})`,
      isCurrent: false,
    }
    
    setWeeks([...weeks, customWeekData])
    setExpandedWeeks(new Set([...Array.from(expandedWeeks), `custom-${customWeekDate}`]))
    setShowCustomWeek(false)
    setCustomWeekDate('')
  }

  const toggleWeek = (weekKey: string) => {
    const newExpanded = new Set(expandedWeeks)
    if (newExpanded.has(weekKey)) {
      newExpanded.delete(weekKey)
    } else {
      newExpanded.add(weekKey)
    }
    setExpandedWeeks(newExpanded)
  }

  const formatDateToLocalString = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const formatDateDisplayCompact = (date: Date) => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ]
    const day = date.getDate()
    const month = months[date.getMonth()]
    return `${day} / ${month}`
  }

  const getMonthName = (date: Date) => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ]
    return months[date.getMonth()]
  }

  const formatTime = (hour: number, minute: number) => {
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  }

  const getMealForDateAndTime = (weekMeals: Meal[], date: string, mealTimeId: string) => {
    return weekMeals.find((m) => m.date === date && m.mealTimeId === mealTimeId)
  }

  const getDayName = (date: Date) => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    return days[date.getDay()]
  }

  const getMealStatus = (meal: Meal, weekMeals: Meal[]): string | null => {
    if (!meal.recipe) return null
    
    // Check if all meals for this day in this week are eaten
    const dayMeals = weekMeals.filter(m => m.date === meal.date && m.recipeId)
    if (dayMeals.length === 0) return null
    
    const allEaten = dayMeals.every(m => m.eaten)
    const someEaten = dayMeals.some(m => m.eaten)
    
    if (allEaten && meal.eaten) {
      return 'champion'
    } else if (meal.eaten) {
      return 'done'
    } else if (someEaten && !meal.eaten) {
      return 'partial'
    }
    return null
  }

  const getStatusBadgeStyle = (status: string | null) => {
    if (!status) return {}
    
    const styles: Record<string, { backgroundColor: string; color: string; padding: string; borderRadius: string; fontSize: string; fontWeight: string }> = {
      done: {
        backgroundColor: 'rgba(40, 167, 69, 0.2)',
        color: '#28a745',
        padding: '0.25rem 0.5rem',
        borderRadius: '4px',
        fontSize: '0.75rem',
        fontWeight: '500',
      },
      champion: {
        backgroundColor: 'rgba(255, 193, 7, 0.3)',
        color: '#ffc107',
        padding: '0.25rem 0.5rem',
        borderRadius: '4px',
        fontSize: '0.75rem',
        fontWeight: '600',
      },
      partial: {
        backgroundColor: 'rgba(108, 117, 125, 0.2)',
        color: '#6c757d',
        padding: '0.25rem 0.5rem',
        borderRadius: '4px',
        fontSize: '0.75rem',
        fontWeight: '500',
      },
    }
    
    return styles[status] || {}
  }

  // Calculate nutrition for a product based on quantity
  const calculateProductNutrition = (product: Product, quantity: number, unit: string): NutritionInfo => {
    if (!product.kcalPer100g && product.kcalPer100g !== 0) {
      return { kcal: 0, protein: 0, fat: 0, carbs: 0, sugar: 0, salt: 0 }
    }

    // Convert quantity to grams
    let grams = 0
    if (unit === 'grams' || unit === 'g') {
      grams = quantity
    } else if (unit === 'kg') {
      grams = quantity * 1000
    } else if (unit === 'ml') {
      grams = quantity // Approximate: 1ml ≈ 1g for most liquids
    } else if (unit === 'liters' || unit === 'l') {
      grams = quantity * 1000
    } else {
      // For pieces, we can't calculate without knowing weight per piece
      return { kcal: 0, protein: 0, fat: 0, carbs: 0, sugar: 0, salt: 0 }
    }

    const factor = grams / 100
    return {
      kcal: (product.kcalPer100g || 0) * factor,
      protein: (product.proteinPer100g || 0) * factor,
      fat: (product.fatPer100g || 0) * factor,
      carbs: (product.carbsPer100g || 0) * factor,
      sugar: (product.sugarPer100g || 0) * factor,
      salt: (product.saltPer100g || 0) * factor,
    }
  }

  // Calculate nutrition for a meal
  const calculateMealNutrition = (meal: Meal): NutritionInfo => {
    let total: NutritionInfo = { kcal: 0, protein: 0, fat: 0, carbs: 0, sugar: 0, salt: 0 }

    if (meal.recipe) {
      // Calculate from recipe products
      const recipe = recipes.find(r => r.id === meal.recipeId)
      if (recipe && recipe.products) {
        try {
          const recipeProducts: RecipeProduct[] = JSON.parse(recipe.products)
          recipeProducts.forEach((rp) => {
            const product = products.find(p => p.id === rp.productId)
            if (product) {
              const nutrition = calculateProductNutrition(product, rp.quantity, product.unit)
              total.kcal += nutrition.kcal
              total.protein += nutrition.protein
              total.fat += nutrition.fat
              total.carbs += nutrition.carbs
              total.sugar += nutrition.sugar
              total.salt += nutrition.salt
            }
          })
        } catch (e) {
          console.error('Error parsing recipe products:', e)
        }
      }
    } else if (meal.products) {
      // Calculate from meal products
      try {
        const mealProducts: MealProduct[] = JSON.parse(meal.products)
        mealProducts.forEach((mp) => {
          const product = products.find(p => p.id === mp.productId)
          if (product) {
            const nutrition = calculateProductNutrition(product, mp.quantity, product.unit)
            total.kcal += nutrition.kcal
            total.protein += nutrition.protein
            total.fat += nutrition.fat
            total.carbs += nutrition.carbs
            total.sugar += nutrition.sugar
            total.salt += nutrition.salt
          }
        })
      } catch (e) {
        console.error('Error parsing meal products:', e)
      }
    }

    return total
  }

  // Calculate daily totals
  const calculateDailyTotals = (weekMeals: Meal[], dateStr: string): NutritionInfo => {
    const dayMeals = weekMeals.filter(m => m.date === dateStr)
    let total: NutritionInfo = { kcal: 0, protein: 0, fat: 0, carbs: 0, sugar: 0, salt: 0 }
    
    dayMeals.forEach(meal => {
      const nutrition = calculateMealNutrition(meal)
      total.kcal += nutrition.kcal
      total.protein += nutrition.protein
      total.fat += nutrition.fat
      total.carbs += nutrition.carbs
      total.sugar += nutrition.sugar
      total.salt += nutrition.salt
    })

    return total
  }

  const formatNutrition = (value: number): string => {
    return value.toFixed(1)
  }

  const renderWeekTable = (week: WeekData, weekKey: string) => {
    const isExpanded = expandedWeeks.has(weekKey)
    // Filter meals for this specific week
    const weekMeals = allMeals.filter((m: Meal) => 
      week.dates.some(d => formatDateToLocalString(d) === m.date)
    )
    
    return (
      <div key={weekKey} className="card" style={{ marginBottom: '1rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            padding: '1rem',
            backgroundColor: week.isCurrent ? '#f0f8ff' : '#f9f9f9',
            borderRadius: '4px',
            marginBottom: isExpanded ? '1rem' : '0',
            minHeight: '48px', // Better touch target
            WebkitTapHighlightColor: 'transparent',
          }}
          onClick={() => toggleWeek(weekKey)}
        >
          <h3 style={{ margin: 0, fontSize: '1rem', flex: 1 }}>{week.label}</h3>
          <span style={{ fontSize: '1.2rem', marginLeft: '1rem' }}>{isExpanded ? '▼' : '▶'}</span>
        </div>
        
        {isExpanded && (
          <div style={{
            overflowX: 'auto',
            WebkitOverflowScrolling: 'touch',
            msOverflowStyle: '-ms-autohiding-scrollbar',
          }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              minWidth: '600px', // Ensure table doesn't get too compressed
            }}>
              <thead>
                <tr>
                  <th style={{
                    padding: '0.75rem 0.5rem',
                    textAlign: 'left',
                    borderBottom: '2px solid #ddd',
                    position: 'sticky',
                    left: 0,
                    backgroundColor: 'white',
                    zIndex: 1,
                  }}>
                    Time
                  </th>
                  {week.dates.map((date) => (
                    <th
                      key={date.toISOString()}
                      style={{
                        padding: '0.75rem 0.5rem',
                        textAlign: 'center',
                        borderBottom: '2px solid #ddd',
                        minWidth: '100px',
                      }}
                    >
                      <div style={{ fontWeight: '500' }}>{getDayName(date)}</div>
                      <div style={{ fontSize: '0.75rem', color: '#666', marginTop: '0.25rem' }}>
                        {formatDateDisplayCompact(date)}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {mealTimes.map((mealTime) => (
                  <tr key={mealTime.id}>
                    <td style={{
                      padding: '0.75rem 0.5rem',
                      borderBottom: '1px solid #eee',
                      position: 'sticky',
                      left: 0,
                      backgroundColor: 'white',
                      zIndex: 1,
                      fontWeight: '500',
                    }}>
                      {formatTime(mealTime.hour, mealTime.minute)}
                    </td>
                    {week.dates.map((date) => {
                      const dateStr = formatDateToLocalString(date)
                      const meal = getMealForDateAndTime(weekMeals, dateStr, mealTime.id)
                      const status = meal ? getMealStatus(meal, weekMeals) : null
                      const statusStyle = getStatusBadgeStyle(status)
                      
                      return (
                        <td
                          key={`${dateStr}-${mealTime.id}`}
                          style={{
                            padding: '0.75rem 0.5rem',
                            borderBottom: '1px solid #eee',
                            textAlign: 'center',
                            position: 'relative',
                            minWidth: '100px',
                          }}
                        >
                          {meal?.recipe ? (
                            <div>
                              <div style={{
                                fontWeight: '500',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.25rem',
                                fontSize: '0.875rem',
                              }}>
                                <span
                                  style={{
                                    wordBreak: 'break-word',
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
                                {status && (
                                  <span style={statusStyle}>
                                    {status === 'champion' ? '🏆' : status === 'done' ? '✓' : '⏳'}
                                  </span>
                                )}
                              </div>
                              {meal.notes && (
                                <div style={{ fontSize: '0.7rem', color: '#666', marginTop: '0.25rem', wordBreak: 'break-word' }}>
                                  {meal.notes}
                                </div>
                              )}
                              {meal.completionNotes && (
                                <div style={{ fontSize: '0.7rem', color: '#dc3545', marginTop: '0.25rem', fontStyle: 'italic', wordBreak: 'break-word' }}>
                                  {meal.completionNotes}
                                </div>
                              )}
                              {(() => {
                                const nutrition = calculateMealNutrition(meal)
                                if (nutrition.kcal > 0 || nutrition.protein > 0) {
                                  return (
                                    <div style={{ 
                                      fontSize: '0.65rem', 
                                      color: '#555', 
                                      marginTop: '0.5rem',
                                      padding: '0.5rem',
                                      background: '#f8f9fa',
                                      borderRadius: '4px',
                                      border: '1px solid #e9ecef'
                                    }}>
                                      <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>Nutrition:</div>
                                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.25rem' }}>
                                        <div>Kcal: <strong>{formatNutrition(nutrition.kcal)}</strong></div>
                                        <div>Protein: <strong>{formatNutrition(nutrition.protein)}g</strong></div>
                                        {nutrition.fat > 0 && <div>Fat: <strong>{formatNutrition(nutrition.fat)}g</strong></div>}
                                        {nutrition.carbs > 0 && <div>Carbs: <strong>{formatNutrition(nutrition.carbs)}g</strong></div>}
                                      </div>
                                    </div>
                                  )
                                }
                                return null
                              })()}
                            </div>
                          ) : meal?.products ? (
                            <div>
                              <div style={{
                                fontWeight: '500',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.25rem',
                                fontSize: '0.875rem',
                              }}>
                                {(() => {
                                  try {
                                    const mealProducts: MealProduct[] = JSON.parse(meal.products)
                                    return mealProducts.map((mp, idx) => {
                                      const product = products.find(p => p.id === mp.productId)
                                      return (
                                        <span key={idx} style={{ wordBreak: 'break-word' }}>
                                          {product?.name || 'Unknown'} ({mp.quantity} {product?.unit || 'pieces'})
                                        </span>
                                      )
                                    })
                                  } catch {
                                    return <span style={{ color: '#999' }}>Invalid products</span>
                                  }
                                })()}
                                {status && (
                                  <span style={statusStyle}>
                                    {status === 'champion' ? '🏆' : status === 'done' ? '✓' : '⏳'}
                                  </span>
                                )}
                              </div>
                              {meal.notes && (
                                <div style={{ fontSize: '0.7rem', color: '#666', marginTop: '0.25rem', wordBreak: 'break-word' }}>
                                  {meal.notes}
                                </div>
                              )}
                              {meal.completionNotes && (
                                <div style={{ fontSize: '0.7rem', color: '#dc3545', marginTop: '0.25rem', fontStyle: 'italic', wordBreak: 'break-word' }}>
                                  {meal.completionNotes}
                                </div>
                              )}
                              {(() => {
                                const nutrition = calculateMealNutrition(meal)
                                if (nutrition.kcal > 0 || nutrition.protein > 0) {
                                  return (
                                    <div style={{ 
                                      fontSize: '0.65rem', 
                                      color: '#555', 
                                      marginTop: '0.5rem',
                                      padding: '0.5rem',
                                      background: '#f8f9fa',
                                      borderRadius: '4px',
                                      border: '1px solid #e9ecef'
                                    }}>
                                      <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>Nutrition:</div>
                                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.25rem' }}>
                                        <div>Kcal: <strong>{formatNutrition(nutrition.kcal)}</strong></div>
                                        <div>Protein: <strong>{formatNutrition(nutrition.protein)}g</strong></div>
                                        {nutrition.fat > 0 && <div>Fat: <strong>{formatNutrition(nutrition.fat)}g</strong></div>}
                                        {nutrition.carbs > 0 && <div>Carbs: <strong>{formatNutrition(nutrition.carbs)}g</strong></div>}
                                      </div>
                                    </div>
                                  )
                                }
                                return null
                              })()}
                            </div>
                          ) : (
                            <div style={{ color: '#999' }}>-</div>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
                {/* Daily Totals Row */}
                <tr style={{ backgroundColor: '#f8f9fa', fontWeight: '600' }}>
                  <td style={{
                    padding: '0.75rem 0.5rem',
                    borderTop: '2px solid #ddd',
                    position: 'sticky',
                    left: 0,
                    backgroundColor: '#f8f9fa',
                    zIndex: 1,
                  }}>
                    Daily Total
                  </td>
                  {week.dates.map((date) => {
                    const dateStr = formatDateToLocalString(date)
                    const dailyTotal = calculateDailyTotals(weekMeals, dateStr)
                    return (
                      <td
                        key={`total-${dateStr}`}
                        style={{
                          padding: '0.75rem 0.5rem',
                          borderTop: '2px solid #ddd',
                          textAlign: 'center',
                          fontSize: '0.75rem',
                        }}
                      >
                        {(dailyTotal.kcal > 0 || dailyTotal.protein > 0) ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <div><strong>{formatNutrition(dailyTotal.kcal)}</strong> kcal</div>
                            <div>P: {formatNutrition(dailyTotal.protein)}g</div>
                            {dailyTotal.fat > 0 && <div>F: {formatNutrition(dailyTotal.fat)}g</div>}
                            {dailyTotal.carbs > 0 && <div>C: {formatNutrition(dailyTotal.carbs)}g</div>}
                          </div>
                        ) : (
                          <span style={{ color: '#999' }}>-</span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    )
  }

  if (loading) {
    return <div>Loading calendar...</div>
  }

  return (
    <div>
      <div style={{
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        justifyContent: 'space-between',
        alignItems: isMobile ? 'stretch' : 'center',
        gap: '1rem',
        marginBottom: '1rem',
      }}>
        <h2 style={{ margin: 0 }}>Meal Calendar</h2>
        <div style={{ width: isMobile ? '100%' : 'auto' }}>
          {!showCustomWeek ? (
            <button
              onClick={() => setShowCustomWeek(true)}
              style={{ width: isMobile ? '100%' : 'auto' }}
            >
              Select Custom Week
            </button>
          ) : (
            <div style={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              gap: '0.5rem',
              alignItems: 'stretch',
            }}>
              <input
                type="date"
                value={customWeekDate}
                onChange={(e) => setCustomWeekDate(e.target.value)}
                style={{ padding: '0.75rem', flex: isMobile ? '1' : 'none', width: isMobile ? '100%' : 'auto' }}
              />
              <button
                onClick={handleCustomWeek}
                disabled={!customWeekDate}
                style={{ flex: isMobile ? '1' : 'none', width: isMobile ? '100%' : 'auto' }}
              >
                Go
              </button>
              <button
                onClick={() => { setShowCustomWeek(false); setCustomWeekDate('') }}
                className="btn-secondary"
                style={{ flex: isMobile ? '1' : 'none', width: isMobile ? '100%' : 'auto' }}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {weeks.map((week, index) => {
        const weekKey = index === 0 ? 'previous' : index === 1 ? 'current' : index === 2 ? 'next' : `custom-${week.dates[0].toISOString()}`
        return renderWeekTable(week, weekKey)
      })}

      {mealTimes.length === 0 && (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: '#999' }}>
          No meal times configured. Please add meal times in the admin dashboard.
        </div>
      )}
    </div>
  )
}




