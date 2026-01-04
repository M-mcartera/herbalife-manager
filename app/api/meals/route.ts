import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    const where: any = {}
    if (startDate && endDate) {
      where.date = {
        gte: startDate,
        lte: endDate,
      }
    }

    const meals = await prisma.meal.findMany({
      where,
      include: {
        mealTime: true,
        recipe: true,
      },
      orderBy: [
        { date: 'asc' },
        { mealTime: { hour: 'asc' } },
        { mealTime: { minute: 'asc' } },
      ],
    })

    return NextResponse.json(meals)
  } catch (error) {
    console.error('Error fetching meals:', error)
    // Return empty array instead of error object to prevent client-side crashes
    return NextResponse.json([], { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { date, mealTimeId, recipeId, products, notes, eaten, completionNotes } = await request.json()

    if (!date || !mealTimeId) {
      return NextResponse.json(
        { error: 'Date and meal time are required' },
        { status: 400 }
      )
    }

    // Validate that either recipeId or products is provided
    if (!recipeId && !products) {
      return NextResponse.json(
        { error: 'Either recipe or products must be provided' },
        { status: 400 }
      )
    }

    const meal = await prisma.meal.upsert({
      where: {
        date_mealTimeId: {
          date,
          mealTimeId,
        },
      },
      update: {
        recipeId: recipeId !== undefined ? (recipeId || null) : undefined,
        products: products !== undefined ? (products || null) : undefined,
        notes: notes !== undefined ? (notes || null) : undefined,
        eaten: eaten !== undefined ? eaten : undefined,
        completionNotes: completionNotes !== undefined ? (completionNotes || null) : undefined,
      },
      create: {
        date,
        mealTimeId,
        recipeId: recipeId || null,
        products: products || null,
        notes: notes || null,
        eaten: eaten || false,
        completionNotes: completionNotes || null,
      },
      include: {
        mealTime: true,
        recipe: true,
      },
    })

    return NextResponse.json(meal)
  } catch (error) {
    console.error('Error creating/updating meal:', error)
    return NextResponse.json(
      { error: 'Failed to create/update meal' },
      { status: 500 }
    )
  }
}

