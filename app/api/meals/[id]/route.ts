import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { eaten, completionNotes } = await request.json()

    // Get the current meal to check if it was already eaten
    const currentMeal = await prisma.meal.findUnique({
      where: { id: params.id },
      include: {
        recipe: true,
      },
    })

    if (!currentMeal) {
      return NextResponse.json(
        { error: 'Meal not found' },
        { status: 404 }
      )
    }

    // Update the meal
    const meal = await prisma.meal.update({
      where: { id: params.id },
      data: {
        ...(eaten !== undefined && { eaten }),
        ...(completionNotes !== undefined && { completionNotes: completionNotes || null }),
      },
      include: {
        mealTime: true,
        recipe: true,
      },
    })

    // Helper function to get products for stock deduction
    const getProductsForStock = () => {
      if (currentMeal.recipe) {
        // Use recipe products
        try {
          return JSON.parse(currentMeal.recipe.products || '[]') as Array<{
            productId: string
            quantity: number
          }>
        } catch {
          return []
        }
      } else if (currentMeal.products) {
        // Use direct meal products
        try {
          return JSON.parse(currentMeal.products) as Array<{
            productId: string
            quantity: number
          }>
        } catch {
          return []
        }
      }
      return []
    }

    // Deduct stock if meal is being marked as eaten (and wasn't already eaten)
    if (eaten === true && currentMeal.eaten === false) {
      try {
        const productsToDeduct = getProductsForStock()

        // Deduct each product from stock
        for (const rp of productsToDeduct) {
          const product = await prisma.product.findUnique({
            where: { id: rp.productId },
          })

          if (product) {
            const newQuantity = Math.max(0, product.quantity - rp.quantity)
            await prisma.product.update({
              where: { id: rp.productId },
              data: { quantity: newQuantity },
            })
          }
        }
      } catch (stockError) {
        console.error('Error deducting stock:', stockError)
        // Don't fail the meal update if stock deduction fails
      }
    }

    // Restore stock if meal is being marked as not eaten (and was previously eaten)
    if (eaten === false && currentMeal.eaten === true) {
      try {
        const productsToRestore = getProductsForStock()

        // Restore each product to stock
        for (const rp of productsToRestore) {
          const product = await prisma.product.findUnique({
            where: { id: rp.productId },
          })

          if (product) {
            await prisma.product.update({
              where: { id: rp.productId },
              data: { quantity: product.quantity + rp.quantity },
            })
          }
        }
      } catch (stockError) {
        console.error('Error restoring stock:', stockError)
        // Don't fail the meal update if stock restoration fails
      }
    }

    return NextResponse.json(meal)
  } catch (error) {
    console.error('Error updating meal:', error)
    return NextResponse.json(
      { error: 'Failed to update meal' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await prisma.meal.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting meal:', error)
    return NextResponse.json(
      { error: 'Failed to delete meal' },
      { status: 500 }
    )
  }
}

