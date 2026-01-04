import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { hour, minute } = await request.json()

    if (hour !== undefined && (hour < 0 || hour > 23)) {
      return NextResponse.json(
        { error: 'Invalid hour' },
        { status: 400 }
      )
    }

    if (minute !== undefined && (minute < 0 || minute > 59)) {
      return NextResponse.json(
        { error: 'Invalid minute' },
        { status: 400 }
      )
    }

    const mealTime = await prisma.mealTime.update({
      where: { id: params.id },
      data: {
        ...(hour !== undefined && { hour }),
        ...(minute !== undefined && { minute }),
      },
    })

    return NextResponse.json(mealTime)
  } catch (error) {
    console.error('Error updating meal time:', error)
    return NextResponse.json(
      { error: 'Failed to update meal time' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await prisma.mealTime.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting meal time:', error)
    return NextResponse.json(
      { error: 'Failed to delete meal time' },
      { status: 500 }
    )
  }
}

