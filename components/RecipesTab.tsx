'use client'

import { useState, useEffect, useRef } from 'react'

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

export default function RecipesTab() {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    products: [] as RecipeProduct[],
  })
  const formRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchData()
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingRecipe) {
        await fetch(`/api/recipes/${editingRecipe.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        })
      } else {
        await fetch('/api/recipes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        })
      }
      fetchData()
      resetForm()
    } catch (error) {
      console.error('Error saving recipe:', error)
    }
  }

  const handleEdit = (recipe: Recipe) => {
    setEditingRecipe(recipe)
    setFormData({
      name: recipe.name,
      description: recipe.description || '',
      products: JSON.parse(recipe.products || '[]'),
    })
    setShowForm(true)
    // Scroll to form after a short delay to ensure it's rendered
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 100)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this recipe?')) return

    try {
      await fetch(`/api/recipes/${id}`, { method: 'DELETE' })
      fetchData()
    } catch (error) {
      console.error('Error deleting recipe:', error)
    }
  }

  const addProductToRecipe = () => {
    setFormData({
      ...formData,
      products: [...formData.products, { productId: '', quantity: 1 }],
    })
  }

  const removeProductFromRecipe = (index: number) => {
    setFormData({
      ...formData,
      products: formData.products.filter((_, i) => i !== index),
    })
  }

  const updateRecipeProduct = (index: number, field: 'productId' | 'quantity', value: string | number) => {
    const updated = [...formData.products]
    updated[index] = { ...updated[index], [field]: value }
    setFormData({ ...formData, products: updated })
  }

  const resetForm = () => {
    setFormData({ name: '', description: '', products: [] })
    setEditingRecipe(null)
    setShowForm(false)
  }

  const getProductName = (productId: string) => {
    return products.find((p) => p.id === productId)?.name || ''
  }

  if (loading) {
    return <div>Loading recipes...</div>
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2>Recipes</h2>
        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'Add Recipe'}
        </button>
      </div>

      {showForm && (
        <div ref={formRef} className="card" style={{ marginBottom: '1rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>
            {editingRecipe ? 'Edit Recipe' : 'Add Recipe'}
          </h3>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem' }}>Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                style={{ width: '100%' }}
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem' }}>Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                style={{ width: '100%', minHeight: '80px' }}
              />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <label>Products</label>
                <button type="button" onClick={addProductToRecipe} className="btn-small">
                  Add Product
                </button>
              </div>
              {formData.products.map((rp, index) => (
                <div
                  key={index}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '2fr 1fr auto',
                    gap: '0.5rem',
                    marginBottom: '0.5rem',
                  }}
                >
                  <select
                    value={rp.productId}
                    onChange={(e) => updateRecipeProduct(index, 'productId', e.target.value)}
                    required
                  >
                    <option value="">Select product</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={rp.quantity}
                    onChange={(e) => updateRecipeProduct(index, 'quantity', parseInt(e.target.value) || 0)}
                    min="1"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => removeProductFromRecipe(index)}
                    className="btn-small btn-danger"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit">{editingRecipe ? 'Update' : 'Create'}</button>
              <button type="button" onClick={resetForm} className="btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        {recipes.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#999', padding: '2rem' }}>
            No recipes yet. Add your first recipe above.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '1rem' }}>
            {recipes.map((recipe) => {
              const recipeProducts = JSON.parse(recipe.products || '[]') as RecipeProduct[]
              return (
                <div
                  key={recipe.id}
                  style={{
                    padding: '1rem',
                    border: '1px solid #eee',
                    borderRadius: '4px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.5rem' }}>
                    <div>
                      <h3 style={{ marginBottom: '0.25rem' }}>{recipe.name}</h3>
                      {recipe.description && (
                        <p style={{ color: '#666', fontSize: '0.875rem' }}>{recipe.description}</p>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => handleEdit(recipe)}
                        className="btn-small"
                      >
                        Edit
                      </button>
                      <button onClick={() => handleDelete(recipe.id)} className="btn-small btn-danger">
                        Delete
                      </button>
                    </div>
                  </div>
                  {recipeProducts.length > 0 && (
                    <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: '#666' }}>
                      <strong>Products:</strong>{' '}
                      {recipeProducts
                        .map((rp) => {
                          const product = products.find((p) => p.id === rp.productId)
                          return product ? `${product.name} (${rp.quantity})` : ''
                        })
                        .filter(Boolean)
                        .join(', ')}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

