'use client'

import { useState } from 'react'
import ProductsTab from './ProductsTab'
import RecipesTab from './RecipesTab'
import MealTimesTab from './MealTimesTab'
import MealsTab from './MealsTab'

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'products' | 'recipes' | 'meal-times' | 'meals'>('products')

  return (
    <div>
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', borderBottom: '2px solid #ddd', flexWrap: 'wrap' }}>
        <button
          onClick={() => setActiveTab('products')}
          style={{
            background: activeTab === 'products' ? '#0070f3' : 'transparent',
            color: activeTab === 'products' ? 'white' : '#333',
            borderBottom: activeTab === 'products' ? '2px solid #0070f3' : '2px solid transparent',
            borderRadius: '0',
            marginBottom: '-2px',
            padding: '0.75rem 1rem',
          }}
        >
          Products
        </button>
        <button
          onClick={() => setActiveTab('recipes')}
          style={{
            background: activeTab === 'recipes' ? '#0070f3' : 'transparent',
            color: activeTab === 'recipes' ? 'white' : '#333',
            borderBottom: activeTab === 'recipes' ? '2px solid #0070f3' : '2px solid transparent',
            borderRadius: '0',
            marginBottom: '-2px',
            padding: '0.75rem 1rem',
          }}
        >
          Recipes
        </button>
        <button
          onClick={() => setActiveTab('meal-times')}
          style={{
            background: activeTab === 'meal-times' ? '#0070f3' : 'transparent',
            color: activeTab === 'meal-times' ? 'white' : '#333',
            borderBottom: activeTab === 'meal-times' ? '2px solid #0070f3' : '2px solid transparent',
            borderRadius: '0',
            marginBottom: '-2px',
            padding: '0.75rem 1rem',
          }}
        >
          Meal Times
        </button>
        <button
          onClick={() => setActiveTab('meals')}
          style={{
            background: activeTab === 'meals' ? '#0070f3' : 'transparent',
            color: activeTab === 'meals' ? 'white' : '#333',
            borderBottom: activeTab === 'meals' ? '2px solid #0070f3' : '2px solid transparent',
            borderRadius: '0',
            marginBottom: '-2px',
            padding: '0.75rem 1rem',
          }}
        >
          Meals
        </button>
      </div>

      {activeTab === 'products' && <ProductsTab />}
      {activeTab === 'recipes' && <RecipesTab />}
      {activeTab === 'meal-times' && <MealTimesTab />}
      {activeTab === 'meals' && <MealsTab />}
    </div>
  )
}
