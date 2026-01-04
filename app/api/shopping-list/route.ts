import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    // Calculate Monday of current week
    const dayOfWeek = today.getDay()
    const currentMonday = new Date(today)
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1
    currentMonday.setDate(today.getDate() - daysToMonday)
    
    // Calculate end of next week (Sunday)
    const nextWeekSunday = new Date(currentMonday)
    nextWeekSunday.setDate(currentMonday.getDate() + 13) // Current week + next week (14 days - 1)
    
    // Format dates
    const startDate = formatDate(currentMonday)
    const endDate = formatDate(nextWeekSunday)
    
    // Get all meals for current and next week (not yet eaten)
    const meals = await prisma.meal.findMany({
      where: {
        date: {
          gte: startDate,
          lte: endDate,
        },
        eaten: false, // Only count meals not yet eaten
        OR: [
          { recipeId: { not: null } },
          { products: { not: null } },
        ],
      },
      include: {
        recipe: true,
      },
    })
    
    // Get all products
    const products = await prisma.product.findMany()
    
    // Calculate required quantities
    const requiredQuantities: Record<string, number> = {}
    
    meals.forEach((meal) => {
      let productsToCount: Array<{ productId: string; quantity: number }> = []
      
      if (meal.recipe) {
        // Use recipe products
        try {
          productsToCount = JSON.parse(meal.recipe.products || '[]') as Array<{
            productId: string
            quantity: number
          }>
        } catch (error) {
          console.error('Error parsing recipe products:', error)
          return
        }
      } else if (meal.products) {
        // Use direct meal products
        try {
          productsToCount = JSON.parse(meal.products) as Array<{
            productId: string
            quantity: number
          }>
        } catch (error) {
          console.error('Error parsing meal products:', error)
          return
        }
      }
      
      productsToCount.forEach((rp) => {
        if (!requiredQuantities[rp.productId]) {
          requiredQuantities[rp.productId] = 0
        }
        requiredQuantities[rp.productId] += rp.quantity
      })
    })
    
    // Create shopping list items
    const shoppingList = products
      .map((product) => {
        const required = requiredQuantities[product.id] || 0
        const needed = Math.max(0, required - product.quantity)
        
        return {
          productId: product.id,
          productName: product.name,
          currentStock: product.quantity,
          required: required,
          needed: needed,
          unit: product.unit,
        }
      })
      .filter((item) => item.needed > 0) // Only show items that need to be purchased
      .sort((a, b) => a.productName.localeCompare(b.productName))
    
    return NextResponse.json({
      shoppingList,
      period: {
        startDate,
        endDate,
        startDateFormatted: formatDateDisplay(currentMonday),
        endDateFormatted: formatDateDisplay(nextWeekSunday),
      },
      totalMeals: meals.length,
    })
  } catch (error) {
    console.error('Error generating shopping list:', error)
    return NextResponse.json(
      { error: 'Failed to generate shopping list' },
      { status: 500 }
    )
  }
}

function formatDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDateDisplay(date: Date): string {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`
}

