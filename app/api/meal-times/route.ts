import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const mealTimes = await prisma.mealTime.findMany({
      orderBy: [{ hour: 'asc' }, { minute: 'asc' }],
    })
    return NextResponse.json(mealTimes)
  } catch (error) {
    console.error('Error fetching meal times:', error)
    // Return empty array instead of error object to prevent client-side crashes
    return NextResponse.json([], { status: 200 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { hour, minute } = await request.json()

    if (hour === undefined || minute === undefined) {
      return NextResponse.json(
        { error: 'Hour and minute are required' },
        { status: 400 }
      )
    }

    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      return NextResponse.json(
        { error: 'Invalid time' },
        { status: 400 }
      )
    }

    const mealTime = await prisma.mealTime.create({
      data: {
        hour,
        minute,
      },
    })

    return NextResponse.json(mealTime)
  } catch (error) {
    console.error('Error creating meal time:', error)
    return NextResponse.json(
      { error: 'Failed to create meal time' },
      { status: 500 }
    )
  }
}

