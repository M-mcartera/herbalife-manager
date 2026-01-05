import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const date = searchParams.get('date') // For getting a specific day's total

    const where: any = {}
    if (date) {
      where.date = date
    } else if (startDate && endDate) {
      where.date = {
        gte: startDate,
        lte: endDate,
      }
    }

    const waterIntakes = await prisma.waterIntake.findMany({
      where,
      include: {
        mealTime: true,
      },
      orderBy: [
        { date: 'asc' },
        { time: 'asc' },
      ],
    })

    return NextResponse.json(waterIntakes)
  } catch (error) {
    console.error('Error fetching water intake:', error)
    // Return empty array instead of error object to prevent client-side crashes
    return NextResponse.json([], { status: 200 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { date, amountMl, time, mealTimeId, notes } = await request.json()

    if (!date || amountMl === undefined) {
      return NextResponse.json(
        { error: 'Date and amount are required' },
        { status: 400 }
      )
    }

    if (amountMl <= 0) {
      return NextResponse.json(
        { error: 'Amount must be greater than 0' },
        { status: 400 }
      )
    }

    const waterIntake = await prisma.waterIntake.create({
      data: {
        date,
        amountMl,
        time: time || null,
        mealTimeId: mealTimeId || null,
        notes: notes || null,
      },
      include: {
        mealTime: true,
      },
    })

    return NextResponse.json(waterIntake)
  } catch (error) {
    console.error('Error creating water intake:', error)
    return NextResponse.json(
      { error: 'Failed to create water intake' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'ID is required' },
        { status: 400 }
      )
    }

    await prisma.waterIntake.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting water intake:', error)
    return NextResponse.json(
      { error: 'Failed to delete water intake' },
      { status: 500 }
    )
  }
}

