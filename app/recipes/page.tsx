'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface Product {
  id: string
  name: string
  quantity: number
  unit: string
}

interface Recipe {
  id: string
  name: string
  description?: string
  products: string
}

interface RecipeProduct {
  productId: string
  quantity: number
}

export default function RecipesPage() {
  const router = useRouter()
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [isMobile, setIsMobile] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchData()
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  useEffect(() => {
    // Check for search query in URL
    const params = new URLSearchParams(window.location.search)
    const searchParam = params.get('search')
    if (searchParam) {
      setSearchQuery(searchParam)
      // Scroll to search input after a short delay
      setTimeout(() => {
        const searchInput = document.getElementById('recipe-search')
        if (searchInput) {
          searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' })
          searchInput.focus()
        }
      }, 100)
    }
  }, [])

  const fetchData = async () => {
    try {
      const [recipesRes, productsRes] = await Promise.all([
        fetch('/api/recipes'),
        fetch('/api/products'),
      ])
      const [recipesData, productsData] = await Promise.all([
        recipesRes.json(),
        productsRes.json(),
      ])
      setRecipes(recipesData)
      setProducts(productsData)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getProductName = (productId: string) => {
    return products.find((p) => p.id === productId)?.name || 'Unknown Product'
  }

  // Filter recipes based on search query
  const filteredRecipes = recipes.filter((recipe) => {
    if (!searchQuery.trim()) return true
    
    const query = searchQuery.toLowerCase()
    const nameMatch = recipe.name.toLowerCase().includes(query)
    const descMatch = recipe.description?.toLowerCase().includes(query) || false
    
    // Also search in product names
    const recipeProducts = JSON.parse(recipe.products || '[]') as RecipeProduct[]
    const productMatch = recipeProducts.some((rp) => {
      const productName = getProductName(rp.productId).toLowerCase()
      return productName.includes(query)
    })
    
    return nameMatch || descMatch || productMatch
  })

  if (loading) {
    return (
      <div className="container">
        <div>Loading recipes...</div>
      </div>
    )
  }

  return (
    <div className="container">
      <header style={{
        marginBottom: '2rem',
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        justifyContent: 'space-between',
        alignItems: isMobile ? 'stretch' : 'center',
        gap: '1rem',
      }}>
        <h1 style={{ margin: 0 }}>Recipes</h1>
        <button onClick={() => router.push('/')} style={{ width: isMobile ? '100%' : 'auto' }}>
          Back to Calendar
        </button>
      </header>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <label htmlFor="recipe-search" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
          Search Recipes
        </label>
        <input
          id="recipe-search"
          type="text"
          placeholder="Search by name, description, or ingredient..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            padding: '0.75rem',
            fontSize: '1rem',
            border: '1px solid #ddd',
            borderRadius: '4px',
          }}
        />
        {searchQuery && (
          <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: '#666' }}>
            Found {filteredRecipes.length} recipe{filteredRecipes.length !== 1 ? 's' : ''}
          </div>
        )}
      </div>

      {recipes.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem', color: '#999' }}>
          No recipes available yet.
        </div>
      ) : filteredRecipes.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem', color: '#999' }}>
          <h2 style={{ marginBottom: '0.5rem' }}>No recipes found</h2>
          <p>Try a different search term.</p>
          <button
            onClick={() => setSearchQuery('')}
            style={{ marginTop: '1rem' }}
            className="btn-secondary"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {filteredRecipes.map((recipe) => {
            const recipeProducts = JSON.parse(recipe.products || '[]') as RecipeProduct[]
            return (
              <div key={recipe.id} className="card">
                <h2 style={{ marginBottom: '0.5rem' }}>{recipe.name}</h2>
                {recipe.description && (
                  <p style={{ color: '#666', marginBottom: '1rem' }}>{recipe.description}</p>
                )}
                {recipeProducts.length > 0 && (
                  <div>
                    <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem', fontWeight: '500' }}>
                      Ingredients:
                    </h3>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                      {recipeProducts.map((rp, index) => {
                        const product = products.find((p) => p.id === rp.productId)
                        return (
                          <li
                            key={index}
                            style={{
                              padding: '0.5rem',
                              marginBottom: '0.5rem',
                              backgroundColor: '#f9f9f9',
                              borderRadius: '4px',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <span>{product?.name || 'Unknown Product'}</span>
                            <span style={{ fontWeight: '500', color: '#0070f3' }}>
                              {rp.quantity} {product?.unit || 'pieces'}
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

