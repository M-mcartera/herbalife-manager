'use client'

import { useState, useEffect, useRef } from 'react'

interface Product {
  id: string
  name: string
  description?: string
  quantity: number
  unit: string
  barcode?: string
  offId?: string
  kcalPer100g?: number | null
  proteinPer100g?: number | null
  fatPer100g?: number | null
  carbsPer100g?: number | null
  sugarPer100g?: number | null
  saltPer100g?: number | null
}

interface OFFProductData {
  name: string
  brands: string
  barcode: string
  offId: string
  kcalPer100g: number | null
  proteinPer100g: number | null
  fatPer100g: number | null
  carbsPer100g: number | null
  sugarPer100g: number | null
  saltPer100g: number | null
  nutriscore?: string | null
  imageUrl?: string | null
}

interface OFFSearchResult {
  barcode: string
  name: string
  brands: string
  imageUrl?: string | null
}

export default function ProductsTab() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [loadingOFF, setLoadingOFF] = useState(false)
  const [offError, setOffError] = useState<string | null>(null)
  const [offSearchQuery, setOffSearchQuery] = useState('')
  const [offSearchResults, setOffSearchResults] = useState<OFFSearchResult[]>([])
  const [loadingSearch, setLoadingSearch] = useState(false)
  const [restockingProduct, setRestockingProduct] = useState<Product | null>(null)
  const [restockQuantity, setRestockQuantity] = useState<number>(0)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    quantity: 0,
    unit: 'pieces',
    barcode: '',
    kcalPer100g: null as number | null,
    proteinPer100g: null as number | null,
    fatPer100g: null as number | null,
    carbsPer100g: null as number | null,
    sugarPer100g: null as number | null,
    saltPer100g: null as number | null,
  })
  const formRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchProducts()
  }, [])

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products')
      const data = await res.json()
      setProducts(data)
    } catch (error) {
      console.error('Error fetching products:', error)
    } finally {
      setLoading(false)
    }
  }

  const searchProducts = async () => {
    if (!offSearchQuery.trim()) {
      setOffSearchResults([])
      return
    }

    setLoadingSearch(true)
    setOffError(null)

    try {
      const res = await fetch(`/api/products/off?search=${encodeURIComponent(offSearchQuery.trim())}`)
      
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || 'Failed to search products')
      }

      const data = await res.json()
      setOffSearchResults(data.results || [])
    } catch (error: any) {
      setOffError(error.message || 'Failed to search products')
      setOffSearchResults([])
      console.error('Error searching products:', error)
    } finally {
      setLoadingSearch(false)
    }
  }

  const selectProductFromSearch = async (result: OFFSearchResult) => {
    setLoadingOFF(true)
    setOffError(null)
    setOffSearchResults([])
    setOffSearchQuery('')

    try {
      const res = await fetch(`/api/products/off?barcode=${encodeURIComponent(result.barcode)}`)
      
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || 'Failed to fetch product details')
      }

      const offData: OFFProductData = await res.json()
      
      // Populate form with OFF data
      setFormData({
        ...formData,
        barcode: offData.barcode,
        name: offData.name || formData.name,
        description: formData.description || offData.brands || '',
        kcalPer100g: offData.kcalPer100g,
        proteinPer100g: offData.proteinPer100g,
        fatPer100g: offData.fatPer100g,
        carbsPer100g: offData.carbsPer100g,
        sugarPer100g: offData.sugarPer100g,
        saltPer100g: offData.saltPer100g,
      })
    } catch (error: any) {
      setOffError(error.message || 'Failed to fetch product details')
      console.error('Error fetching product details:', error)
    } finally {
      setLoadingOFF(false)
    }
  }

  const lookupProduct = async () => {
    if (!formData.barcode.trim()) {
      setOffError('Please enter a barcode')
      return
    }

    setLoadingOFF(true)
    setOffError(null)

    try {
      const res = await fetch(`/api/products/off?barcode=${encodeURIComponent(formData.barcode.trim())}`)
      
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || 'Failed to fetch product')
      }

      const offData: OFFProductData = await res.json()
      
      // Populate form with OFF data
      setFormData({
        ...formData,
        name: offData.name || formData.name,
        description: formData.description || offData.brands || '',
        kcalPer100g: offData.kcalPer100g,
        proteinPer100g: offData.proteinPer100g,
        fatPer100g: offData.fatPer100g,
        carbsPer100g: offData.carbsPer100g,
        sugarPer100g: offData.sugarPer100g,
        saltPer100g: offData.saltPer100g,
      })
    } catch (error: any) {
      setOffError(error.message || 'Failed to lookup product')
      console.error('Error looking up product:', error)
    } finally {
      setLoadingOFF(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const payload: any = {
        name: formData.name,
        description: formData.description,
        quantity: formData.quantity,
        unit: formData.unit,
        // Always include nutrition values (can be manually entered or from OFF)
        kcalPer100g: formData.kcalPer100g,
        proteinPer100g: formData.proteinPer100g,
        fatPer100g: formData.fatPer100g,
        carbsPer100g: formData.carbsPer100g,
        sugarPer100g: formData.sugarPer100g,
        saltPer100g: formData.saltPer100g,
      }

      // Include barcode and OFF ID if barcode is provided
      if (formData.barcode.trim()) {
        payload.barcode = formData.barcode.trim()
        payload.offId = formData.barcode.trim()
      } else {
        // Allow clearing barcode when updating
        payload.barcode = null
        payload.offId = null
      }

      if (editingProduct) {
        await fetch(`/api/products/${editingProduct.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      } else {
        await fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      }
      fetchProducts()
      resetForm()
    } catch (error) {
      console.error('Error saving product:', error)
    }
  }

  const handleEdit = (product: Product) => {
    setEditingProduct(product)
    setFormData({
      name: product.name,
      description: product.description || '',
      quantity: product.quantity,
      unit: product.unit,
      barcode: product.barcode || '',
      kcalPer100g: product.kcalPer100g || null,
      proteinPer100g: product.proteinPer100g || null,
      fatPer100g: product.fatPer100g || null,
      carbsPer100g: product.carbsPer100g || null,
      sugarPer100g: product.sugarPer100g || null,
      saltPer100g: product.saltPer100g || null,
    })
    setShowForm(true)
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 100)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return

    try {
      await fetch(`/api/products/${id}`, { method: 'DELETE' })
      fetchProducts()
    } catch (error) {
      console.error('Error deleting product:', error)
    }
  }

  const handleRestock = (product: Product) => {
    setRestockingProduct(product)
    setRestockQuantity(0)
  }

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!restockingProduct || restockQuantity <= 0) return

    try {
      const newQuantity = restockingProduct.quantity + restockQuantity
      await fetch(`/api/products/${restockingProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quantity: newQuantity,
        }),
      })
      fetchProducts()
      setRestockingProduct(null)
      setRestockQuantity(0)
    } catch (error) {
      console.error('Error restocking product:', error)
      alert('Failed to restock product')
    }
  }

  const cancelRestock = () => {
    setRestockingProduct(null)
    setRestockQuantity(0)
  }

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      quantity: 0,
      unit: 'pieces',
      barcode: '',
      kcalPer100g: null,
      proteinPer100g: null,
      fatPer100g: null,
      carbsPer100g: null,
      sugarPer100g: null,
      saltPer100g: null,
    })
    setEditingProduct(null)
    setShowForm(false)
    setOffError(null)
    setOffSearchQuery('')
    setOffSearchResults([])
  }

  // Filter products based on search query
  const filteredProducts = products.filter((product) => {
    if (!searchQuery.trim()) return true
    
    const query = searchQuery.toLowerCase()
    const nameMatch = product.name.toLowerCase().includes(query)
    const descMatch = product.description?.toLowerCase().includes(query) || false
    const barcodeMatch = product.barcode?.includes(query) || false
    
    return nameMatch || descMatch || barcodeMatch
  })

  const formatNutrition = (value: number | null | undefined): string => {
    if (value === null || value === undefined) return '-'
    return value.toFixed(1)
  }

  if (loading) {
    return <div>Loading products...</div>
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2>Products</h2>
        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'Add Product'}
        </button>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <label htmlFor="product-search" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
          Search Products
        </label>
        <input
          id="product-search"
          type="text"
          placeholder="Search by name, description, or barcode..."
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
            Found {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''}
            <button
              onClick={() => setSearchQuery('')}
              style={{
                marginLeft: '0.5rem',
                padding: '0.25rem 0.5rem',
                fontSize: '0.875rem',
                background: 'transparent',
                color: '#0070f3',
                border: '1px solid #0070f3',
              }}
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {showForm && (
        <div ref={formRef} className="card" style={{ marginBottom: '1rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>
            {editingProduct ? 'Edit Product' : 'Add Product'}
          </h3>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                Search Open Food Facts
              </label>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input
                  type="text"
                  value={offSearchQuery}
                  onChange={(e) => setOffSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      searchProducts()
                    }
                  }}
                  placeholder="Search by product name (e.g., 'milk', 'bread')..."
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  onClick={searchProducts}
                  disabled={loadingSearch || !offSearchQuery.trim()}
                  style={{ whiteSpace: 'nowrap' }}
                >
                  {loadingSearch ? 'Searching...' : 'Search'}
                </button>
              </div>
              
              {offSearchResults.length > 0 && (
                <div style={{ 
                  marginTop: '0.5rem', 
                  maxHeight: '200px', 
                  overflowY: 'auto',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  background: '#fff'
                }}>
                  {offSearchResults.map((result) => (
                    <div
                      key={result.barcode}
                      onClick={() => selectProductFromSearch(result)}
                      style={{
                        padding: '0.75rem',
                        cursor: 'pointer',
                        borderBottom: '1px solid #eee',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#f5f5f5'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#fff'
                      }}
                    >
                      {result.imageUrl && (
                        <img
                          src={result.imageUrl}
                          alt={result.name}
                          style={{
                            width: '50px',
                            height: '50px',
                            objectFit: 'contain',
                            borderRadius: '4px',
                          }}
                        />
                      )}
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: '500', fontSize: '0.9rem' }}>{result.name}</div>
                        {result.brands && (
                          <div style={{ fontSize: '0.75rem', color: '#666' }}>{result.brands}</div>
                        )}
                        <div style={{ fontSize: '0.75rem', color: '#999', fontFamily: 'monospace' }}>
                          Barcode: {result.barcode}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ marginTop: '1rem', marginBottom: '0.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Or enter barcode directly (EAN-13)
                </label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    placeholder="Enter barcode to lookup nutrition data"
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    onClick={lookupProduct}
                    disabled={loadingOFF || !formData.barcode.trim()}
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    {loadingOFF ? 'Loading...' : 'Lookup'}
                  </button>
                </div>
              </div>

              {offError && (
                <div style={{ marginTop: '0.5rem', color: '#d32f2f', fontSize: '0.875rem' }}>
                  {offError}
                </div>
              )}
              {formData.kcalPer100g !== null && (
                <div style={{ marginTop: '0.5rem', padding: '0.75rem', background: '#f5f5f5', borderRadius: '4px', fontSize: '0.875rem' }}>
                  <strong>Nutrition per 100g:</strong> {formatNutrition(formData.kcalPer100g)} kcal, {formatNutrition(formData.proteinPer100g)}g protein
                </div>
              )}
            </div>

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
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Quantity</label>
                <input
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Unit</label>
                <select
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  style={{ width: '100%' }}
                >
                  <option value="pieces">Pieces</option>
                  <option value="grams">Grams</option>
                  <option value="kg">Kilograms</option>
                  <option value="liters">Liters</option>
                  <option value="ml">Milliliters</option>
                </select>
              </div>
            </div>

            <div style={{ marginBottom: '1rem', padding: '1rem', background: '#f8f9fa', borderRadius: '4px', border: '1px solid #e9ecef' }}>
              <h4 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1rem' }}>
                Nutrition Information (per 100g)
                {formData.kcalPer100g !== null && (
                  <span style={{ fontSize: '0.875rem', fontWeight: 'normal', color: '#28a745', marginLeft: '0.5rem' }}>
                    (from Open Food Facts)
                  </span>
                )}
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: '500' }}>
                    Energy (kcal)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.kcalPer100g !== null ? formData.kcalPer100g : ''}
                    onChange={(e) => setFormData({ ...formData, kcalPer100g: e.target.value ? parseFloat(e.target.value) : null })}
                    placeholder="kcal per 100g"
                    style={{ width: '100%', padding: '0.5rem', fontSize: '0.875rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: '500' }}>
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.proteinPer100g !== null ? formData.proteinPer100g : ''}
                    onChange={(e) => setFormData({ ...formData, proteinPer100g: e.target.value ? parseFloat(e.target.value) : null })}
                    placeholder="g per 100g"
                    style={{ width: '100%', padding: '0.5rem', fontSize: '0.875rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: '500' }}>
                    Fat (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.fatPer100g !== null ? formData.fatPer100g : ''}
                    onChange={(e) => setFormData({ ...formData, fatPer100g: e.target.value ? parseFloat(e.target.value) : null })}
                    placeholder="g per 100g"
                    style={{ width: '100%', padding: '0.5rem', fontSize: '0.875rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: '500' }}>
                    Carbohydrates (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.carbsPer100g !== null ? formData.carbsPer100g : ''}
                    onChange={(e) => setFormData({ ...formData, carbsPer100g: e.target.value ? parseFloat(e.target.value) : null })}
                    placeholder="g per 100g"
                    style={{ width: '100%', padding: '0.5rem', fontSize: '0.875rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: '500' }}>
                    Sugar (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.sugarPer100g !== null ? formData.sugarPer100g : ''}
                    onChange={(e) => setFormData({ ...formData, sugarPer100g: e.target.value ? parseFloat(e.target.value) : null })}
                    placeholder="g per 100g"
                    style={{ width: '100%', padding: '0.5rem', fontSize: '0.875rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', fontWeight: '500' }}>
                    Salt (g)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.saltPer100g !== null ? formData.saltPer100g : ''}
                    onChange={(e) => setFormData({ ...formData, saltPer100g: e.target.value ? parseFloat(e.target.value) : null })}
                    placeholder="g per 100g"
                    style={{ width: '100%', padding: '0.5rem', fontSize: '0.875rem' }}
                  />
                </div>
              </div>
              <div style={{ marginTop: '0.75rem', fontSize: '0.75rem', color: '#666' }}>
                💡 You can manually enter nutrition values or use Open Food Facts lookup above. Values are editable.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit">{editingProduct ? 'Update' : 'Create'}</button>
              <button type="button" onClick={resetForm} className="btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        {products.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#999', padding: '2rem' }}>
            No products yet. Add your first product above.
          </div>
        ) : filteredProducts.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#999', padding: '2rem' }}>
            No products found matching &quot;{searchQuery}&quot;
            <button
              onClick={() => setSearchQuery('')}
              style={{ marginTop: '1rem', display: 'block', margin: '1rem auto 0' }}
              className="btn-secondary"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #ddd' }}>
                  <th style={{ padding: '0.75rem', textAlign: 'left' }}>Name</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left' }}>Barcode</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left' }}>Nutrition (per 100g)</th>
                  <th style={{ padding: '0.75rem', textAlign: 'right' }}>Stock</th>
                  <th style={{ padding: '0.75rem', textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => (
                  <tr key={product.id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '0.75rem' }}>
                      <div style={{ fontWeight: '500' }}>{product.name}</div>
                      {product.description && (
                        <div style={{ fontSize: '0.875rem', color: '#666', marginTop: '0.25rem' }}>
                          {product.description}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '0.75rem', fontFamily: 'monospace', fontSize: '0.875rem' }}>
                      {product.barcode || '-'}
                    </td>
                    <td style={{ padding: '0.75rem', fontSize: '0.875rem' }}>
                      {product.kcalPer100g !== null ? (
                        <div>
                          <div><strong>{formatNutrition(product.kcalPer100g)}</strong> kcal</div>
                          <div>Protein: {formatNutrition(product.proteinPer100g)}g</div>
                          {product.fatPer100g !== null && (
                            <div>Fat: {formatNutrition(product.fatPer100g)}g</div>
                          )}
                          {product.carbsPer100g !== null && (
                            <div>Carbs: {formatNutrition(product.carbsPer100g)}g</div>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: '#999' }}>No nutrition data</span>
                      )}
                    </td>
                    <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                      {product.quantity} {product.unit}
                    </td>
                    <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <button
                          onClick={() => handleRestock(product)}
                          className="btn-small"
                          style={{ backgroundColor: '#28a745', color: 'white', border: 'none' }}
                        >
                          Restock
                        </button>
                        <button
                          onClick={() => handleEdit(product)}
                          className="btn-small"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="btn-small btn-danger"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Restock Modal */}
      {restockingProduct && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }} onClick={cancelRestock}>
          <div className="card" style={{
            maxWidth: '500px',
            width: '90%',
            maxHeight: '90vh',
            overflow: 'auto',
          }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>
              Restock: {restockingProduct.name}
            </h3>
            <div style={{ marginBottom: '1rem', padding: '0.75rem', background: '#f5f5f5', borderRadius: '4px' }}>
              <div><strong>Current Stock:</strong> {restockingProduct.quantity} {restockingProduct.unit}</div>
            </div>
            <form onSubmit={handleRestockSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Quantity to Add ({restockingProduct.unit}) *
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={restockQuantity || ''}
                  onChange={(e) => setRestockQuantity(parseFloat(e.target.value) || 0)}
                  required
                  autoFocus
                  style={{ width: '100%', padding: '0.75rem', fontSize: '1rem' }}
                />
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setRestockQuantity(1)}
                    className="btn-small"
                    style={{ fontSize: '0.875rem' }}
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    onClick={() => setRestockQuantity(5)}
                    className="btn-small"
                    style={{ fontSize: '0.875rem' }}
                  >
                    +5
                  </button>
                  <button
                    type="button"
                    onClick={() => setRestockQuantity(10)}
                    className="btn-small"
                    style={{ fontSize: '0.875rem' }}
                  >
                    +10
                  </button>
                  <button
                    type="button"
                    onClick={() => setRestockQuantity(100)}
                    className="btn-small"
                    style={{ fontSize: '0.875rem' }}
                  >
                    +100
                  </button>
                </div>
              </div>
              {restockQuantity > 0 && (
                <div style={{ marginBottom: '1rem', padding: '0.75rem', background: '#e7f3ff', borderRadius: '4px' }}>
                  <div><strong>Current:</strong> {restockingProduct.quantity} {restockingProduct.unit}</div>
                  <div><strong>Adding:</strong> {restockQuantity} {restockingProduct.unit}</div>
                  <div style={{ marginTop: '0.5rem', fontSize: '1.1rem', fontWeight: '600', color: '#0070f3' }}>
                    <strong>New Total:</strong> {restockingProduct.quantity + restockQuantity} {restockingProduct.unit}
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="submit" style={{ flex: 1 }}>
                  Add Stock
                </button>
                <button type="button" onClick={cancelRestock} className="btn-secondary" style={{ flex: 1 }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
