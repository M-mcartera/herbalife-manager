import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      orderBy: { name: 'asc' },
    })
    return NextResponse.json(products)
  } catch (error) {
    console.error('Error fetching products:', error)
    // Return empty array instead of error object to prevent client-side crashes
    return NextResponse.json([], { status: 200 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const {
      name,
      description,
      quantity,
      unit,
      barcode,
      offId,
      kcalPer100g,
      proteinPer100g,
      fatPer100g,
      carbsPer100g,
      sugarPer100g,
      saltPer100g,
    } = await request.json()

    if (!name) {
      return NextResponse.json(
        { error: 'Product name is required' },
        { status: 400 }
      )
    }

    const product = await prisma.product.create({
      data: {
        name,
        description: description || null,
        quantity: quantity || 0,
        unit: unit || 'pieces',
        barcode: barcode || null,
        offId: offId || null,
        kcalPer100g: kcalPer100g || null,
        proteinPer100g: proteinPer100g || null,
        fatPer100g: fatPer100g || null,
        carbsPer100g: carbsPer100g || null,
        sugarPer100g: sugarPer100g || null,
        saltPer100g: saltPer100g || null,
        offDataUpdatedAt: (barcode || offId) ? new Date() : null,
      },
    })

    return NextResponse.json(product)
  } catch (error) {
    console.error('Error creating product:', error)
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    )
  }
}

