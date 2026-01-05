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

    const weights = await prisma.weightEntry.findMany({
      where,
      orderBy: {
        date: 'asc',
      },
    })

    return NextResponse.json(weights)
  } catch (error) {
    console.error('Error fetching weight entries:', error)
    // Return empty array instead of error object to prevent client-side crashes
    return NextResponse.json([], { status: 200 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { date, weightKg, notes } = await request.json()

    if (!date || weightKg === undefined) {
      return NextResponse.json(
        { error: 'Date and weight are required' },
        { status: 400 }
      )
    }

    if (weightKg <= 0) {
      return NextResponse.json(
        { error: 'Weight must be greater than 0' },
        { status: 400 }
      )
    }

    const weightEntry = await prisma.weightEntry.upsert({
      where: {
        date,
      },
      update: {
        weightKg,
        notes: notes || null,
      },
      create: {
        date,
        weightKg,
        notes: notes || null,
      },
    })

    return NextResponse.json(weightEntry)
  } catch (error) {
    console.error('Error creating/updating weight entry:', error)
    return NextResponse.json(
      { error: 'Failed to create/update weight entry' },
      { status: 500 }
    )
  }
}

