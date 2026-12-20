import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FaFire, FaHeart, FaLeaf, FaPlus, FaRegHeart, FaStar, FaTimes } from 'react-icons/fa'
import { useStore } from '../../context/useStore'

const money = (amount) => `PKR ${Number(amount).toLocaleString('en-PK')}`

export default function ProductCard({ product, compact = false, deal = false }) {
  const { addToCart, wishlist, toggleWishlist } = useStore()
  const navigate = useNavigate()
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [added, setAdded] = useState(false)
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] || null)
  const saved = wishlist.includes(product._id)
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : null
  const price = selectedSize?.price ?? product.price
  const ingredients = Array.isArray(product.ingredients)
    ? product.ingredients.join(', ')
    : product.ingredients || 'Fresh ingredients, prepared to order.'
  const itemForCart = {
    ...product,
    price,
    size: selectedSize?.name || '',
  }

  const handleAdd = () => {
    addToCart(itemForCart)
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1200)
  }

  const handleOrder = () => {
    addToCart(itemForCart)
    navigate('/cart')
  }

  return (
    <>
      <article className={`dish-card${compact ? ' dish-card--compact' : ''}${deal ? ' dish-card--deal' : ''}`}>
        <div className="dish-card__image-wrap">
          <img
            src={product.image}
            alt={product.name}
            className="dish-card__image"
            loading="lazy"
            onError={(event) => {
              event.currentTarget.onerror = null
              event.currentTarget.src = '/food-placeholder.svg'
            }}
          />
          {discount && <span className="dish-card__discount">{discount}% off</span>}
          {!deal && product.badge && <span className="dish-card__label">{product.badge}</span>}
          {!deal && (
            <button
              className={`icon-button dish-card__wish${saved ? ' is-saved' : ''}`}
              onClick={() => toggleWishlist(product._id)}
              aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              {saved ? <FaHeart /> : <FaRegHeart />}
            </button>
          )}
          {!deal && <span className={`diet-tag${product.vegetarian ? ' diet-tag--veg' : ''}`}><i />{product.vegetarian ? 'Vegetarian' : 'Non-veg'}</span>}
        </div>
        <div className="dish-card__content">
          <div className="dish-card__meta">
            {!deal && <span>{product.category}</span>}
            {!deal && <span className="spice-label"><FaFire /> {['No heat', 'Mild', 'Medium', 'Hot'][product.spicyLevel || 0]}</span>}
            {!deal && <span className="rating">
              {Number(product.rating || 0) > 0
                ? <><FaStar /> {Number(product.rating).toFixed(1)} <small>({product.reviewCount || product.reviews || 0})</small></>
                : 'New dish'}
            </span>}
          </div>
          <h3>{product.name}</h3>
          {!compact && <p className="dish-card__description">{product.description}</p>}
          {product.sizes?.length > 0 && (
            <label className="size-picker">
              <span>Choose a size</span>
              <select
                value={selectedSize?.name || ''}
                onChange={(event) => setSelectedSize(product.sizes.find((size) => size.name === event.target.value) || null)}
                aria-label={`Choose a size for ${product.name}`}
              >
                {product.sizes.map((size) => (
                  <option key={size.name} value={size.name}>{size.name} · {money(size.price)}</option>
                ))}
              </select>
            </label>
          )}
          <div className="dish-card__foot">
            <div className="price">{money(price)}{product.oldPrice && <del>{money(product.oldPrice)}</del>}</div>
            <span className={`availability${product.available === false ? ' is-unavailable' : ''}`}>
              {product.available === false ? 'Sold out' : 'Ready to order'}
            </span>
          </div>
          <div className="dish-card__actions">
            <button className="button button--primary button--small" disabled={product.available === false} onClick={handleAdd}>
              {added ? 'Added to cart ✓' : <><FaPlus /> Add to cart</>}
            </button>
            {!deal && <>
              <button className="button button--outline button--small" disabled={product.available === false} onClick={handleOrder}>
                Order now
              </button>
              <button className="button button--text button--small" onClick={() => setDetailsOpen(true)}>Details</button>
            </>}
          </div>
        </div>
      </article>
      {detailsOpen && (
        <div className="modal-backdrop" role="presentation" onClick={(event) => event.target === event.currentTarget && setDetailsOpen(false)}>
          <section className="dish-modal" role="dialog" aria-modal="true" aria-labelledby={`dish-${product._id}`}>
            <button className="icon-button dish-modal__close" onClick={() => setDetailsOpen(false)} aria-label="Close details"><FaTimes /></button>
            <img
              src={product.image}
              alt=""
              className="dish-modal__image"
              onError={(event) => {
                event.currentTarget.onerror = null
                event.currentTarget.src = '/food-placeholder.svg'
              }}
            />
            <div className="dish-modal__body">
              <span className="eyebrow">{product.category} · {product.vegetarian ? 'Vegetarian' : 'Made with meat'}</span>
              <h2 id={`dish-${product._id}`}>{product.name}</h2>
              <p>{product.description}</p>
              <p className="dish-modal__ingredients"><strong>Ingredients:</strong> {ingredients}</p>
              {product.sizes?.length > 0 && (
                <label className="size-picker size-picker--modal">
                  <span>Choose a size</span>
                  <select
                    value={selectedSize?.name || ''}
                    onChange={(event) => setSelectedSize(product.sizes.find((size) => size.name === event.target.value) || null)}
                    aria-label={`Choose a size for ${product.name}`}
                  >
                    {product.sizes.map((size) => (
                      <option key={size.name} value={size.name}>{size.name} · {money(size.price)}</option>
                    ))}
                  </select>
                </label>
              )}
              <div className="dish-modal__notes">
                <span><FaStar /> {Number(product.rating || 0) > 0 ? `${Number(product.rating).toFixed(1)} sample rating` : 'New dish · no ratings yet'}</span>
                <span><FaLeaf /> Spice level {product.spicyLevel ?? 0}/3</span>
              </div>
              <div className="dish-modal__buy">
                <strong>{money(price)}</strong>
                <button className="button button--primary" disabled={product.available === false} onClick={() => { handleAdd(); setDetailsOpen(false) }}>
                  Add to cart <FaPlus />
                </button>
                <button className="button button--outline" disabled={product.available === false} onClick={handleOrder}>
                  Order now
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
