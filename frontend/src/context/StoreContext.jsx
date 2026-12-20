import { useEffect, useMemo, useState } from 'react'
import StoreContext from './storeContext'
import api from '../services/api'

const getCartKey = (item) => item.cartKey || `${item._id}${item.size ? `::${item.size}` : ''}`

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key)
    return stored ? JSON.parse(stored) : fallback
  } catch {
    return fallback
  }
}

export function StoreProvider({ children }) {
  const [cart, setCart] = useState(() => readStorage('pb_cart', []))
  const [wishlist, setWishlist] = useState(() => readStorage('pb_wishlist', []))
  const [user, setUser] = useState(() => localStorage.getItem('pb_token') ? readStorage('pb_user', null) : null)
  const [authLoading, setAuthLoading] = useState(() => Boolean(localStorage.getItem('pb_token')))
  const [coupon, setCoupon] = useState(null)

  useEffect(() => localStorage.setItem('pb_cart', JSON.stringify(cart)), [cart])
  useEffect(() => localStorage.setItem('pb_wishlist', JSON.stringify(wishlist)), [wishlist])
  useEffect(() => localStorage.setItem('pb_user', JSON.stringify(user)), [user])

  useEffect(() => {
    const clearSession = () => {
      localStorage.removeItem('pb_token')
      setUser(null)
      setAuthLoading(false)
    }
    window.addEventListener('pb:auth-expired', clearSession)
    return () => window.removeEventListener('pb:auth-expired', clearSession)
  }, [])

  useEffect(() => {
    let active = true
    const token = localStorage.getItem('pb_token')
    if (!token) {
      return () => { active = false }
    }
    api.get('/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => {
        if (active && localStorage.getItem('pb_token') === token) setUser(data.user)
      })
      .catch((error) => {
        if (active && localStorage.getItem('pb_token') === token && error.response?.status !== 401) setAuthLoading(false)
      })
      .finally(() => {
        if (active && localStorage.getItem('pb_token') === token) setAuthLoading(false)
      })
    return () => { active = false }
  }, [])

  const addToCart = (product, quantity = 1) => {
    const cartKey = getCartKey(product)
    setCart((items) => {
      const existing = items.find((item) => getCartKey(item) === cartKey)
      return existing
        ? items.map((item) => getCartKey(item) === cartKey ? { ...item, quantity: item.quantity + quantity } : item)
        : [...items, { ...product, cartKey, quantity }]
    })
  }
  const updateQuantity = (id, quantity) => setCart((items) => (
    quantity <= 0 ? items.filter((item) => getCartKey(item) !== id) : items.map((item) => getCartKey(item) === id ? { ...item, quantity } : item)
  ))
  const removeFromCart = (id) => setCart((items) => items.filter((item) => getCartKey(item) !== id))
  const toggleWishlist = (id) => setWishlist((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id])
  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      localStorage.removeItem('pb_token')
      setUser(null)
      setAuthLoading(false)
    }
  }
  const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0)
  const delivery = subtotal === 0 || subtotal >= 3000 ? 0 : 250
  const discount = coupon ? Math.round(subtotal * coupon.percent / 100) : 0
  const total = Math.max(0, subtotal + delivery - discount)
  const itemCount = cart.reduce((count, item) => count + item.quantity, 0)

  const value = useMemo(() => ({
    cart, wishlist, user, authLoading, coupon, subtotal, delivery, discount, total, itemCount,
    addToCart, updateQuantity, removeFromCart, toggleWishlist, logout, setUser, setAuthLoading, setCoupon,
    async applyCoupon(code) {
      const { data } = await api.post('/coupons/validate', { code, subtotal })
      setCoupon({ code: data.coupon.code, percent: data.coupon.discountPercent })
      return data.coupon
    },
    clearCart: () => { setCart([]); setCoupon(null) },
  }), [cart, wishlist, user, authLoading, coupon, subtotal, delivery, discount, total, itemCount])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

