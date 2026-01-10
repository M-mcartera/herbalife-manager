import { NextRequest, NextResponse } from 'next/server'

interface OFFProduct {
  code: string
  product?: {
    product_name?: string
    product_name_en?: string
    brands?: string
    nutriments?: {
      // Open Food Facts uses hyphens in actual API responses
      [key: string]: number | undefined
      // TypeScript-friendly definitions (underscore format)
      energy_kcal_100g?: number
      proteins_100g?: number
      fat_100g?: number
      carbohydrates_100g?: number
      sugars_100g?: number
      salt_100g?: number
    }
    nutriscore_grade?: string
    image_url?: string
    image_front_url?: string
  }
  status: number
  status_verbose: string
}

interface OFFSearchResult {
  code: string
  product_name?: string
  product_name_en?: string
  brands?: string
  image_url?: string
  image_front_url?: string
}

interface OFFSearchResponse {
  products: OFFSearchResult[]
  count: number
  page: number
  page_size: number
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const barcode = searchParams.get('barcode')
  const search = searchParams.get('search')

  // Text search
  if (search) {
    try {
      const offSearchUrl = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(search)}&search_simple=1&action=process&json=1&page_size=20&fields=code,product_name,product_name_en,brands,image_url,image_front_url`
      const response = await fetch(offSearchUrl, {
        headers: {
          'User-Agent': 'Herbalife-Manager/1.0 (https://github.com/yourusername/herbalife-manager)',
        },
      })

      if (!response.ok) {
        return NextResponse.json(
          { error: 'Failed to search Open Food Facts' },
          { status: response.status }
        )
      }

      const data: OFFSearchResponse = await response.json()

      // Format search results
      const results = (data.products || []).map((product) => ({
        barcode: product.code,
        name: product.product_name_en || product.product_name || 'Unknown Product',
        brands: product.brands || '',
        imageUrl: product.image_front_url || product.image_url || null,
      }))

      return NextResponse.json({ results, count: data.count || 0 })
    } catch (error) {
      console.error('Error searching Open Food Facts:', error)
      return NextResponse.json(
        { error: 'Failed to search products' },
        { status: 500 }
      )
    }
  }

  // Barcode lookup
  if (!barcode) {
    return NextResponse.json(
      { error: 'Barcode or search query is required' },
      { status: 400 }
    )
  }

  try {
    // Open Food Facts API endpoint
    const offUrl = `https://world.openfoodfacts.org/api/v2/product/${barcode}.json`
    const response = await fetch(offUrl, {
      headers: {
        'User-Agent': 'Herbalife-Manager/1.0 (https://github.com/yourusername/herbalife-manager)',
      },
    })

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch from Open Food Facts' },
        { status: response.status }
      )
    }

    const data: OFFProduct = await response.json()

    if (data.status === 0 || !data.product) {
      return NextResponse.json(
        { error: 'Product not found in Open Food Facts database' },
        { status: 404 }
      )
    }

    const product = data.product
    const nutriments = product.nutriments || {}
    
    // Open Food Facts uses hyphens in actual API responses (energy-kcal_100g)
    // We need to access them dynamically since TypeScript types use underscores
    const nutrimentsAny = nutriments as Record<string, number | undefined>

    // Extract nutrition data per 100g
    // Try both hyphen format (actual API) and underscore format (TypeScript types)
    const nutritionData = {
      name: product.product_name_en || product.product_name || 'Unknown Product',
      brands: product.brands || '',
      barcode: data.code,
      offId: data.code,
      // Nutrition per 100g - try both hyphen and underscore formats
      kcalPer100g: nutrimentsAny['energy-kcal_100g'] || nutriments.energy_kcal_100g || nutrimentsAny['energy-kcal'] || null,
      proteinPer100g: nutrimentsAny['proteins_100g'] || nutriments.proteins_100g || null,
      fatPer100g: nutrimentsAny['fat_100g'] || nutriments.fat_100g || null,
      carbsPer100g: nutrimentsAny['carbohydrates_100g'] || nutriments.carbohydrates_100g || null,
      sugarPer100g: nutrimentsAny['sugars_100g'] || nutriments.sugars_100g || null,
      saltPer100g: nutrimentsAny['salt_100g'] || nutriments.salt_100g || null,
      nutriscore: product.nutriscore_grade || null,
      imageUrl: product.image_front_url || product.image_url || null,
    }

    return NextResponse.json(nutritionData)
  } catch (error) {
    console.error('Error fetching from Open Food Facts:', error)
    return NextResponse.json(
      { error: 'Failed to fetch product data' },
      { status: 500 }
    )
  }
}
