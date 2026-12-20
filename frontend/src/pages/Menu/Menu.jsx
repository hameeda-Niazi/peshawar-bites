import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FaArrowLeft, FaFilter, FaSearch, FaTimes } from 'react-icons/fa'
import ProductCard from '../../components/menu/ProductCard'
import { categories as localCategories, products as sampleProducts } from '../../data/products'
import api from '../../services/api'

const initialFilters = {
  diet: 'all',
  min: '',
  max: '',
  rating: 'all',
  spicy: 'all',
  availability: 'all',
  popularity: false,
  offers: false,
}

const categoryLabels = {
  'All dishes': 'All Items',
  'Sides & Add-ons': 'Sides',
}

const getCategoryLabel = (category) => categoryLabels[category] || category

export default function Menu() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedCategory = searchParams.get('category')
  const selectedCategory = localCategories.includes(requestedCategory) ? requestedCategory : 'All dishes'
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState(initialFilters)
  const [sort, setSort] = useState('popular')
  const [visibleCount, setVisibleCount] = useState(6)
  const [loading, setLoading] = useState(true)
  const [usingSamples, setUsingSamples] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)

  useEffect(() => {
    let active = true
    api.get('/products?limit=100')
      .then(({ data }) => {
        if (!active) return
        const liveProducts = data.products || data
        const currentMenu = liveProducts.filter((product) => localCategories.includes(product.category))
        const isCurrentMenu = currentMenu.some((product) => product.category === 'Pizza')
          && currentMenu.some((product) => product.category === 'Deals')
        if (isCurrentMenu) {
          setProducts(currentMenu)
        } else {
          setProducts(sampleProducts)
          setUsingSamples(true)
        }
      })
      .catch(() => {
        if (active) {
          setProducts(sampleProducts)
          setUsingSamples(true)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    const matches = products.filter((product) => {
      const ingredients = Array.isArray(product.ingredients)
        ? product.ingredients.join(' ')
        : product.ingredients || ''
      const isAvailable = product.available !== false
      return (!query || `${product.name} ${product.description} ${product.category} ${ingredients}`.toLowerCase().includes(query))
        && (selectedCategory === 'All dishes' || product.category === selectedCategory)
        && (filters.diet === 'all' || Boolean(product.vegetarian) === (filters.diet === 'veg'))
        && (filters.min === '' || Number(product.price) >= Number(filters.min))
        && (filters.max === '' || Number(product.price) <= Number(filters.max))
        && (filters.rating === 'all' || Number(product.rating || 0) >= Number(filters.rating))
        && (filters.spicy === 'all' || Number(product.spicyLevel || 0) === Number(filters.spicy))
        && (filters.availability === 'all' || isAvailable === (filters.availability === 'available'))
        && (!filters.popularity || Number(product.popularity || 0) >= 80)
        && (!filters.offers || Boolean(product.oldPrice || product.offer))
    })
    const sorted = [...matches]
    if (sort === 'price-asc') sorted.sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price)
    if (sort === 'newest') sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    if (sort === 'popular') sorted.sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
    if (sort === 'rating') sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0))
    return sorted
  }, [products, search, filters, sort, selectedCategory])

  const isDealsPage = selectedCategory === 'Deals'
  const update = (key, value) => {
    if (key === 'category') {
      setSearchParams(value === 'All dishes' ? {} : { category: value }, { replace: true })
    } else {
      setFilters((current) => ({ ...current, [key]: value }))
    }
    setVisibleCount(6)
  }
  const clearFilters = () => {
    setSearch('')
    setFilters(initialFilters)
    setSearchParams({}, { replace: true })
    setSort('popular')
    setVisibleCount(6)
  }
  const activeFilters = selectedCategory !== 'All dishes'
    || filters.diet !== 'all'
    || filters.min
    || filters.max
    || filters.rating !== 'all'
    || filters.spicy !== 'all'
    || filters.availability !== 'all'
    || filters.popularity
    || filters.offers
    || search

  const filterPanel = (
    <aside className="filter-panel">
      <div className="filter-panel__heading">
        <h3>Filter dishes</h3>
        <button className="icon-button filter-close" onClick={() => setFilterOpen(false)} aria-label="Close filters"><FaTimes /></button>
      </div>
      <div className="filter-group">
        <h4>Category</h4>
        {localCategories.map((category) => (
          <label className="filter-option" key={category}>
            <input type="radio" name="category" checked={selectedCategory === category} onChange={() => update('category', category)} />
            {getCategoryLabel(category)}
          </label>
        ))}
      </div>
      <div className="filter-group">
        <h4>Price range <small>(PKR)</small></h4>
        <div className="price-inputs">
          <input type="number" min="0" placeholder="Min" value={filters.min} onChange={(event) => update('min', event.target.value)} aria-label="Minimum price" />
          <span>to</span>
          <input type="number" min="0" placeholder="Max" value={filters.max} onChange={(event) => update('max', event.target.value)} aria-label="Maximum price" />
        </div>
      </div>
      <div className="filter-group">
        <h4>Dietary</h4>
        <label className="filter-option"><input type="radio" name="diet" checked={filters.diet === 'all'} onChange={() => update('diet', 'all')} />Any diet</label>
        <label className="filter-option"><input type="radio" name="diet" checked={filters.diet === 'veg'} onChange={() => update('diet', 'veg')} />Vegetarian</label>
        <label className="filter-option"><input type="radio" name="diet" checked={filters.diet === 'nonveg'} onChange={() => update('diet', 'nonveg')} />Non-vegetarian</label>
      </div>
      <div className="filter-group">
        <h4>Guest rating</h4>
        <select className="filter-select" value={filters.rating} onChange={(event) => update('rating', event.target.value)}>
          <option value="all">Any rating</option><option value="4.5">4.5 & up</option><option value="4">4.0 & up</option><option value="3">3.0 & up</option>
        </select>
      </div>
      <div className="filter-group">
        <h4>Spice level</h4>
        <select className="filter-select" value={filters.spicy} onChange={(event) => update('spicy', event.target.value)}>
          <option value="all">Any spice level</option><option value="0">No heat</option><option value="1">Mild</option><option value="2">Medium</option><option value="3">Hot</option>
        </select>
      </div>
      <div className="filter-group">
        <h4>Availability</h4>
        <select className="filter-select" value={filters.availability} onChange={(event) => update('availability', event.target.value)}>
          <option value="all">Any availability</option><option value="available">Available now</option><option value="unavailable">Sold out</option>
        </select>
      </div>
      <div className="filter-group filter-toggles">
        <label className="filter-option"><input type="checkbox" checked={filters.popularity} onChange={(event) => update('popularity', event.target.checked)} />Popular favourites</label>
        <label className="filter-option"><input type="checkbox" checked={filters.offers} onChange={(event) => update('offers', event.target.checked)} />Special offers</label>
      </div>
      {activeFilters && <button className="clear-filters" onClick={clearFilters}>Clear all filters</button>}
      <button className="button button--primary filter-done" onClick={() => setFilterOpen(false)}>Show {filtered.length} dishes</button>
    </aside>
  )

  return (
    <div className={`menu-page${isDealsPage ? ' menu-page--deals' : ''}`}>
      <section className="menu-intro section-wrap">
        <div className="menu-intro__title">
          <span className="eyebrow">{isDealsPage ? 'Good food, better value' : 'Fresh from our kitchen'}</span>
          <h1>{isDealsPage ? 'Deals & Combos' : 'Explore Our Menu'}</h1>
          {isDealsPage && <button className="button button--outline menu-back-button" type="button" onClick={clearFilters}><FaArrowLeft aria-hidden="true" /> Back to Menu</button>}
        </div>
        <label className="menu-search">
          <FaSearch aria-hidden="true" />
          <input
            value={search}
            onChange={(event) => { setSearch(event.target.value); setVisibleCount(6) }}
            placeholder="Search dishes or ingredients"
            aria-label="Search dishes, ingredients or categories"
          />
        </label>
      </section>

      <section className="menu-section section-wrap">
        <div className="menu-heading">
          <p>{loading ? 'Loading menu…' : `${filtered.length} ${filtered.length === 1 ? 'item' : 'items'}${isDealsPage ? ' available' : ' to choose from'}`}</p>
          <div className="menu-toolbar">
            {!isDealsPage && <button className="button button--outline filter-toggle" onClick={() => setFilterOpen(true)}><FaFilter /> Filters</button>}
            {!isDealsPage && (
              <label className="sort-control">
                <span>Sort by</span>
                <select value={sort} onChange={(event) => setSort(event.target.value)}>
                  <option value="popular">Most popular</option>
                  <option value="price-asc">Price: low to high</option>
                  <option value="price-desc">Price: high to low</option>
                  <option value="newest">Newest first</option>
                  <option value="rating">Highest rated</option>
                </select>
              </label>
            )}
          </div>
        </div>

        <nav className="menu-category-tabs" aria-label="Filter menu by category">
          {localCategories.map((category) => (
            <button
              key={category}
              className={selectedCategory === category ? 'is-selected' : ''}
              aria-pressed={selectedCategory === category}
              onClick={() => update('category', category)}
            >
              {getCategoryLabel(category)}
            </button>
          ))}
        </nav>

        <div className={`menu-layout${filterOpen ? ' filters-open' : ''}`}>
          {!isDealsPage && (
            <>
              <button className="filter-scrim" aria-label="Close filters" onClick={() => setFilterOpen(false)} />
              {filterPanel}
            </>
          )}
          <div className="menu-results">
            {usingSamples && <p className="notice notice--info">Showing the demo menu because the matching live menu is not available yet. Prices are estimates in PKR.</p>}
            {loading
              ? <div className="dish-grid">{Array.from({ length: 6 }, (_, index) => <div className="dish-skeleton" key={index}><div /><span /><span /></div>)}</div>
              : filtered.length
                ? <><div className="dish-grid">{filtered.slice(0, visibleCount).map((product) => <ProductCard key={product._id || product.slug} product={product} deal={isDealsPage} />)}</div>{visibleCount < filtered.length && <div className="load-more"><button className="button button--outline" onClick={() => setVisibleCount((count) => count + 6)}>Load more dishes</button></div>}</>
                : <div className="empty-state"><h2>No dishes found</h2><p>Try a different search or clear some filters.</p><button className="button button--primary" onClick={clearFilters}>Clear filters</button></div>}
          </div>
        </div>
      </section>
    </div>
  )
}
