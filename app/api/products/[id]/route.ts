import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const updateData: any = {}
    if (name) updateData.name = name
    if (description !== undefined) updateData.description = description
    if (quantity !== undefined) updateData.quantity = quantity
    if (unit) updateData.unit = unit
    if (barcode !== undefined) updateData.barcode = barcode || null
    if (offId !== undefined) updateData.offId = offId || null
    if (kcalPer100g !== undefined) updateData.kcalPer100g = kcalPer100g || null
    if (proteinPer100g !== undefined) updateData.proteinPer100g = proteinPer100g || null
    if (fatPer100g !== undefined) updateData.fatPer100g = fatPer100g || null
    if (carbsPer100g !== undefined) updateData.carbsPer100g = carbsPer100g || null
    if (sugarPer100g !== undefined) updateData.sugarPer100g = sugarPer100g || null
    if (saltPer100g !== undefined) updateData.saltPer100g = saltPer100g || null
    if (barcode || offId) updateData.offDataUpdatedAt = new Date()

    const product = await prisma.product.update({
      where: { id: params.id },
      data: updateData,
    })

    return NextResponse.json(product)
  } catch (error) {
    console.error('Error updating product:', error)
    return NextResponse.json(
      { error: 'Failed to update product' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await prisma.product.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting product:', error)
    return NextResponse.json(
      { error: 'Failed to delete product' },
      { status: 500 }
    )
  }
}

