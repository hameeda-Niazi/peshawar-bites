import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { FaArrowRight, FaBoxOpen, FaCheckCircle, FaHeart, FaMinus, FaPlus, FaShoppingBag, FaTrashAlt, FaWhatsapp } from 'react-icons/fa'
import ProductCard from '../components/menu/ProductCard'
import { useStore } from '../context/useStore'
import { products as sampleProducts } from '../data/products'
import { CONTACT_EMAIL, CONTACT_PHONE, createWhatsAppOrderUrl } from '../data/restaurant'
import api, { getErrorMessage } from '../services/api'

const money = (amount) => `PKR ${Number(amount || 0).toLocaleString('en-PK')}`
const cartLineKey = (item) => item.cartKey || `${item._id}${item.size ? `::${item.size}` : ''}`
const orderRefreshInterval = 5000
const orderStatusLabels = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  ready_for_pickup: 'Ready for pickup',
  rider_assigned: 'Rider assigned',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

function useMyOrders() {
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    let loading = false
    const loadOrders = async (force = false) => {
      if (loading || (!force && document.visibilityState === 'hidden')) return
      loading = true
      try {
        const { data } = await api.get('/orders/my')
        if (active) {
          setOrders(data.orders || [])
          setError('')
        }
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError))
      } finally {
        loading = false
      }
    }
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') loadOrders(true)
    }

    loadOrders(true)
    const interval = window.setInterval(loadOrders, orderRefreshInterval)
    window.addEventListener('focus', refreshWhenVisible)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      active = false
      window.clearInterval(interval)
      window.removeEventListener('focus', refreshWhenVisible)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [])

  return { orders, error }
}

function OrderStatusBadge({ status }) {
  const knownStatus = Object.hasOwn(orderStatusLabels, status)
  const className = knownStatus ? status : 'unknown'
  const label = knownStatus ? orderStatusLabels[status] : 'Status unavailable'
  return <span className={`status-pill status-pill--${className}`} aria-label={`Order status: ${label}`}>{label}</span>
}

const readSessionValue = (key) => {
  try {
    return sessionStorage.getItem(key) || ''
  } catch {
    return ''
  }
}

export function AuthPage({ register = false }) {
  const [values, setValues] = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { setUser, setAuthLoading } = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { data } = await api.post(register ? '/auth/register' : '/auth/login', values)
      const role = data.user?.role
      const validRole = role === 'admin' || role === 'customer' || role === 'user'
      if (!data.token || !validRole || (register && role === 'admin')) {
        throw new Error('The server returned an invalid account session. Please try again.')
      }
      localStorage.setItem('pb_token', data.token)
      setUser(data.user)
      setAuthLoading(false)
      const requestedPath = location.state?.from
      const validPath = typeof requestedPath === 'string'
        && requestedPath.startsWith('/')
        && !requestedPath.startsWith('//')
      const roleCompatiblePath = validPath && (role === 'admin'
        ? requestedPath === '/admin' || requestedPath.startsWith('/admin/')
        : requestedPath === '/account' || requestedPath === '/orders' || requestedPath.startsWith('/orders/'))
      const returnTo = !register && validPath && roleCompatiblePath
        ? requestedPath
        : null
      navigate(returnTo || (role === 'admin' ? '/admin' : '/account'), { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-story"><span className="eyebrow eyebrow--light">Pull up a chair</span><h1>{register ? 'There’s always room at our table.' : 'Good to have you back.'}</h1><p>{register ? 'Create an account to keep your orders and favourites close.' : 'Sign in to pick up where you left off.'}</p><div className="auth-story__quote">“The best meals are the ones we share.”</div></div>
      <div className="auth-form-wrap"><form className="auth-form" onSubmit={submit}><span className="eyebrow">{register ? 'Join our table' : 'Welcome back'}</span><h2>{register ? 'Create your account' : 'Sign in to your account'}</h2><p>{register ? 'A few details and you’re all set.' : 'Your next favourite is only a few clicks away.'}</p>
        {register && <label>Your name<input autoComplete="name" value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} required /></label>}
        <label>Email address<input type="email" autoComplete="email" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} required /></label>
        {register && <label>Phone number<input type="tel" autoComplete="tel" value={values.phone} onChange={(event) => setValues({ ...values, phone: event.target.value })} required /></label>}
        <label>Password<input type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength="8" value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} required /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button--primary button--full" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <FaArrowRight /></button>
        <p className="auth-form__switch">{register ? 'Already part of the family?' : 'New around here?'} <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link></p>
      </form></div>
    </div>
  )
}

export function Cart() {
  const { cart, updateQuantity, removeFromCart, subtotal, delivery, discount, total, coupon, applyCoupon, clearCart, user } = useStore()
  const [code, setCode] = useState('')
  const [couponMessage, setCouponMessage] = useState('')
  const [couponError, setCouponError] = useState(false)
  const [customerName, setCustomerName] = useState(user?.name || '')
  const apply = async (event) => {
    event.preventDefault()
    setCouponMessage('')
    setCouponError(false)
    try {
      const applied = await applyCoupon(code)
      setCouponMessage(`${applied.discountPercent}% off applied to your order.`)
    } catch (error) {
      setCouponError(true)
      setCouponMessage(getErrorMessage(error))
    }
  }

  return <section className="page-section section-wrap"><div className="page-title"><span className="eyebrow">Saved for supper</span><h1>Your cart<span className="title-dot">.</span></h1><p>All the good things you’ve picked out.</p></div>
    {!cart.length ? <div className="empty-state empty-state--large"><span className="empty-state__icon"><FaShoppingBag /></span><h2>Your bag’s taking a breather</h2><p>Find something lovely to bring to the table.</p><Link to="/menu" className="button button--primary">Explore the menu <FaArrowRight /></Link></div>
      : <div className="cart-layout"><div className="cart-items">{cart.map((item) => <article className="cart-item" key={cartLineKey(item)}><img src={item.image} alt={item.name} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = '/food-placeholder.svg' }} /><div className="cart-item__details"><Link to="/menu">{item.name}</Link><span>{item.category}{item.size ? ` · ${item.size}` : ''}</span><strong>{money(item.price)}</strong></div><div className="quantity-control"><button onClick={() => updateQuantity(cartLineKey(item), item.quantity - 1)} aria-label={`Decrease ${item.name} quantity`}><FaMinus /></button><span>{item.quantity}</span><button onClick={() => updateQuantity(cartLineKey(item), item.quantity + 1)} aria-label={`Increase ${item.name} quantity`}><FaPlus /></button></div><button className="remove-item" onClick={() => removeFromCart(cartLineKey(item))} aria-label={`Remove ${item.name}`}><FaTrashAlt /></button></article>)}<div className="cart-actions"><Link to="/menu" className="text-link">← Keep browsing</Link><button className="button button--text" type="button" onClick={clearCart}>Clear cart</button></div><p className="demo-price-note">Menu prices are demo estimates in PKR. Please confirm current prices and availability on WhatsApp.</p></div>
        <aside className="order-summary"><h2>Order summary</h2><div className="summary-row"><span>Subtotal</span><span>{money(subtotal)}</span></div><div className="summary-row"><span>Delivery</span><span>{delivery ? money(delivery) : 'On us'}</span></div>{discount > 0 && <div className="summary-row summary-row--discount"><span>Discount{coupon ? ` · ${coupon.code}` : ''}</span><span>−{money(discount)}</span></div>}<div className="summary-total"><span>Total</span><strong>{money(total)}</strong></div>{delivery > 0 && <p className="delivery-note">Add {money(3000 - subtotal)} more for free delivery.</p>}
          <form className="coupon-form" onSubmit={apply}><label htmlFor="coupon-code">Got a little code?</label><div><input id="coupon-code" value={code} onChange={(event) => setCode(event.target.value)} placeholder="Enter code" /><button className="button button--outline" type="submit">Apply</button></div>{couponMessage && <small className={couponError ? 'form-error' : 'form-success'}>{couponMessage}</small>}</form>
          <form className="whatsapp-order-form" onSubmit={(event) => { event.preventDefault(); window.open(createWhatsAppOrderUrl(cart, total, customerName), '_blank', 'noopener,noreferrer') }}>
            <label htmlFor="whatsapp-customer-name">Your name for the order</label>
            <input id="whatsapp-customer-name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} autoComplete="name" required />
            <button type="submit" className="button button--primary button--full"><FaWhatsapp /> Place WhatsApp order</button>
          </form>
          <Link to="/checkout" className="button button--outline button--full">Continue to checkout <FaArrowRight /></Link><p className="secure-note">WhatsApp orders are confirmed directly with the restaurant. Secure card checkout appears at checkout when enabled.</p>
        </aside></div>}
  </section>
}

export function Checkout() {
  const { cart, subtotal, delivery, discount, total, coupon, clearCart, user } = useStore()
  const [values, setValues] = useState({ name: user?.name || '', phone: user?.phone || '', email: user?.email || '', address: '', city: 'Peshawar', instructions: '', paymentMethod: 'cash_on_delivery' })
  const [error, setError] = useState('')
  const [paymentOptionsError, setPaymentOptionsError] = useState('')
  const [cardPaymentsAvailable, setCardPaymentsAvailable] = useState(false)
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const itemCount = cart.reduce((count, item) => count + item.quantity, 0)

  useEffect(() => {
    let active = true
    api.get('/orders/payment-options')
      .then(({ data }) => { if (active) setCardPaymentsAvailable(Boolean(data.card)) })
      .catch((requestError) => { if (active) setPaymentOptionsError(getErrorMessage(requestError)) })
    return () => { active = false }
  }, [])

  if (!cart.length) return <section className="page-section section-wrap checkout-page"><div className="empty-state empty-state--large"><h2>Your bag is empty</h2><p>Let’s find something worth sharing.</p><Link to="/menu" className="button button--primary">Browse the menu</Link></div></section>
  const setField = (event) => setValues({ ...values, [event.target.name]: event.target.value })
  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { data } = await api.post('/orders', {
        customer: { name: values.name, phone: values.phone, email: values.email, address: values.address, city: values.city, instructions: values.instructions },
        items: cart.map((item) => ({ product: item._id, size: item.size || '', quantity: item.quantity })),
        paymentMethod: values.paymentMethod,
        couponCode: coupon?.code,
      })
      if (values.paymentMethod === 'card') {
        if (!data.checkoutUrl || !data.paymentReturnToken || !data.order?._id) throw new Error('The secure payment provider did not return a complete checkout session. Your cart has been kept.')
        sessionStorage.setItem(`pb_payment_return_${data.order._id}`, data.paymentReturnToken)
        window.location.assign(data.checkoutUrl)
        return
      }
      clearCart()
      const query = new URLSearchParams({ order: data.order._id })
      if (data.trackingToken) query.set('access', data.trackingToken)
      navigate(`/order-success?${query.toString()}`, { state: { order: data.order } })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return <section className="page-section section-wrap checkout-page"><div className="page-title"><span className="eyebrow">Almost around the table</span><h1>Checkout<span className="title-dot">.</span></h1><p>Tell us where to bring the good stuff.</p></div><form className="checkout-layout" onSubmit={submit}><div className="checkout-form">
    <div className="form-card"><h2>Delivery details</h2><div className="form-grid"><label>Full name<input name="name" autoComplete="name" value={values.name} onChange={setField} required /></label><label>Phone number<input name="phone" type="tel" autoComplete="tel" value={values.phone} onChange={setField} required /></label><label className="form-grid__full">Email address<input name="email" type="email" autoComplete="email" value={values.email} onChange={setField} required /></label><label className="form-grid__full">Delivery address<input name="address" autoComplete="street-address" value={values.address} onChange={setField} required /></label><label>City<input name="city" autoComplete="address-level2" value={values.city} onChange={setField} required /></label><label className="form-grid__full">Anything we should know? <small>(optional)</small><textarea name="instructions" value={values.instructions} onChange={setField} rows="3" placeholder="Gate code, spice preferences, or a note for the kitchen…" /></label></div></div>
    <div className="form-card"><h2>How would you like to pay?</h2>
      <label className="payment-option"><input type="radio" name="paymentMethod" value="cash_on_delivery" checked={values.paymentMethod === 'cash_on_delivery'} onChange={setField} /><span><strong>Cash on delivery</strong><small>Pay when your order arrives</small></span><b>COD</b></label>
      <label className={`payment-option${cardPaymentsAvailable ? '' : ' payment-option--disabled'}`}><input type="radio" name="paymentMethod" value="card" checked={values.paymentMethod === 'card'} onChange={setField} disabled={!cardPaymentsAvailable} /><span><strong>Visa or Mastercard</strong><small>{cardPaymentsAvailable ? 'Secure checkout hosted by Safepay' : 'Secure card checkout is not configured yet'}</small></span><b>VISA · MC</b></label>
      {paymentOptionsError && <p className="form-error" role="alert">{paymentOptionsError}</p>}
      <p className="secure-note">Card details are entered on Safepay’s secure checkout and are never stored by this restaurant.</p>
    </div>
    {error && <p className="form-error form-error--box" role="alert">{error}</p>}
  </div><aside className="order-summary checkout-summary"><h2>Order summary <span>{itemCount} {itemCount === 1 ? 'item' : 'items'}</span></h2>{cart.map((item) => <div className="summary-product" key={cartLineKey(item)}><img src={item.image || '/food-placeholder.svg'} alt="" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = '/food-placeholder.svg' }} /><span>{item.name}<small>{item.size ? `${item.size} · ` : ''}Qty {item.quantity}</small></span><strong>{money(item.price * item.quantity)}</strong></div>)}<div className="summary-row"><span>Subtotal</span><span>{money(subtotal)}</span></div><div className="summary-row"><span>Delivery charges</span><span>{delivery ? money(delivery) : 'On us'}</span></div>{discount > 0 && <div className="summary-row summary-row--discount"><span>Discount{coupon ? ` · ${coupon.code}` : ''}</span><span>−{money(discount)}</span></div>}<div className="summary-total"><span>Total</span><strong>{money(total)}</strong></div><button className="button button--primary button--full checkout-submit" type="submit" disabled={busy}>{busy ? 'Placing your order…' : 'Place order · ' + money(total)} <FaArrowRight /></button></aside></form></section>
}

function ChangePasswordForm() {
  const [values, setValues] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setNotice('')
    setError('')
    if (values.newPassword !== values.confirmPassword) {
      setError('The new passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const { data } = await api.put('/auth/password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      })
      setNotice(data.message)
      setValues({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form-card account-profile" onSubmit={submit}>
      <span className="eyebrow">Account security</span>
      <h2>Change your password</h2>
      <div className="form-grid">
        <label className="form-grid__full">Current password<input type="password" autoComplete="current-password" value={values.currentPassword} onChange={(event) => setValues({ ...values, currentPassword: event.target.value })} required /></label>
        <label>New password<input type="password" autoComplete="new-password" minLength="8" value={values.newPassword} onChange={(event) => setValues({ ...values, newPassword: event.target.value })} required /></label>
        <label>Confirm new password<input type="password" autoComplete="new-password" minLength="8" value={values.confirmPassword} onChange={(event) => setValues({ ...values, confirmPassword: event.target.value })} required /></label>
      </div>
      {notice && <p className="form-success">{notice}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button--outline" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button>
    </form>
  )
}

export function Account() {
  const { user, setUser, logout, wishlist, cart } = useStore()
  const { orders, error: ordersError } = useMyOrders()
  const [savedProducts, setSavedProducts] = useState([])
  const [wishlistError, setWishlistError] = useState('')
  const [profile, setProfile] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all(wishlist.map(async (id) => {
      const sample = sampleProducts.find((product) => product._id === id)
      if (sample) return sample
      const { data } = await api.get(`/products/${id}`)
      return data.product
    }))
      .then((items) => { if (active) setSavedProducts(items.filter(Boolean)) })
      .catch((requestError) => { if (active) setWishlistError(getErrorMessage(requestError)) })
    return () => { active = false }
  }, [wishlist])

  if (!user) {
    return <section className="page-section section-wrap"><div className="empty-state"><h2>Sign in to see your account</h2><Link to="/login" className="button button--primary">Sign in</Link></div></section>
  }

  const saveProfile = async (event) => {
    event.preventDefault()
    setMessage('')
    setError('')
    setBusy(true)
    try {
      const { data } = await api.put('/auth/me', profile)
      setUser(data.user)
      setMessage('Your details have been saved.')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const pendingOrders = orders.filter((order) => !['delivered', 'cancelled'].includes(order.status))
  const completedOrders = orders.filter((order) => order.status === 'delivered')

  return (
    <section className="page-section section-wrap">
      <div className="page-title"><span className="eyebrow">Your place at the table</span><h1>Hello, {user.name?.split(' ')[0] || 'friend'}<span className="title-dot">.</span></h1><p>Keep an eye on your orders and update your details.</p></div>
      <div className="account-layout">
        <aside className="account-nav"><Link className="is-current" to="/account">My account</Link><Link to="/orders">My orders <span>{orders.length}</span></Link><button onClick={async () => { try { await logout() } catch (requestError) { setError(getErrorMessage(requestError)) } }}>Sign out</button></aside>
        <div className="account-content">
          <div className="account-stats">
            <div><FaBoxOpen /><strong>{orders.length}</strong><span>Orders placed</span></div>
            <div><FaShoppingBag /><strong>{pendingOrders.length}</strong><span>In the kitchen</span></div>
            <div><FaCheckCircle /><strong>{completedOrders.length}</strong><span>Meals enjoyed</span></div>
            <div><FaHeart /><strong>{wishlist.length}</strong><span>Saved dishes</span></div>
          </div>
          {ordersError && <p className="form-error form-error--box">{ordersError}</p>}
          <form className="form-card account-profile" onSubmit={saveProfile}>
            <div className="form-card__heading"><div><span className="eyebrow">Your details</span><h2>Profile information</h2></div></div>
            <div className="form-grid">
              <label>Full name<input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} required /></label>
              <label>Email address<input type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} required /></label>
              <label>Phone number<input value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} /></label>
            </div>
            {message && <p className="form-success">{message}</p>}
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button--primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
          </form>
          <ChangePasswordForm />
          <div className="account-section-heading"><h2>Recent orders</h2><Link to="/orders" className="text-link">See all <FaArrowRight /></Link></div>
          {orders.length ? <OrderList orders={orders.slice(0, 3)} /> : <p className="muted-copy">Nothing cooking just yet. <Link to="/menu">Find your first favourite.</Link></p>}
          {wishlistError && <p className="form-error">{wishlistError}</p>}
          {savedProducts.length > 0 && <><div className="account-section-heading"><h2>Your saved dishes</h2></div><div className="dish-grid">{savedProducts.map((product) => <ProductCard key={product._id} product={product} compact />)}</div></>}
          {cart.length > 0 && <p className="account-cart-note">You have {cart.length} lovely thing{cart.length === 1 ? '' : 's'} in your bag. <Link to="/cart">Finish your order →</Link></p>}
        </div>
      </div>
    </section>
  )
}

const trackingStages = [
  { status: 'pending', title: 'Order placed', description: 'We received your order.' },
  { status: 'confirmed', title: 'Order confirmed', description: 'The restaurant confirmed your order.' },
  { status: 'preparing', title: 'Preparing', description: 'Your food is being prepared.' },
  { status: 'ready_for_pickup', title: 'Ready for pickup', description: 'Your order is ready for the rider.' },
  { status: 'rider_assigned', title: 'Rider assigned', description: 'A rider has been assigned to your delivery.' },
  { status: 'out_for_delivery', title: 'Out for delivery', description: 'Your rider is on the way.' },
  { status: 'delivered', title: 'Delivered', description: 'Your order has been delivered.' },
]

function OrderTracking({ order }) {
  const history = order.statusHistory || []
  const currentIndex = trackingStages.findIndex((stage) => stage.status === order.status)
  const completedIndex = Math.max(currentIndex, ...history.map((entry) => trackingStages.findIndex((stage) => stage.status === entry.status)))
  const createdAt = order.createdAt ? new Date(order.createdAt) : null
  const estimatedDeliveryDate = order.estimatedDeliveryAt
    ? new Date(order.estimatedDeliveryAt)
    : createdAt && !Number.isNaN(createdAt.getTime()) ? new Date(createdAt.getTime() + 60 * 60 * 1000) : null
  const estimatedDelivery = estimatedDeliveryDate && !Number.isNaN(estimatedDeliveryDate.getTime()) ? estimatedDeliveryDate : null

  return <div className="order-tracking">
    <div className="order-tracking__heading"><strong>Live order tracking</strong><OrderStatusBadge status={order.status} /></div>
    {order.status === 'cancelled'
      ? <p className="order-tracking__notice">This order was cancelled. Contact the restaurant if you need help.</p>
      : <p className="order-tracking__estimate">Estimated preparation: about {order.estimatedPreparationMinutes || 25} minutes · {estimatedDelivery ? `Estimated delivery: ${estimatedDelivery.toLocaleString()}` : 'Delivery estimate will be shared after confirmation.'}</p>}
    <ol className="order-timeline">
      {trackingStages.map((stage, index) => {
        const update = history.find((entry) => entry.status === stage.status)
        const complete = index <= completedIndex
        return <li className={`order-timeline__step${complete ? ' is-complete' : ''}${order.status === stage.status ? ' is-current' : ''}`} key={stage.status}>
          <span className="order-timeline__marker">{complete ? <FaCheckCircle /> : null}</span>
          <span className="order-timeline__copy"><strong>{stage.title}</strong><small>{stage.description}</small>{stage.status === 'rider_assigned' && order.assignedRider && <small>Rider: {order.assignedRider}</small>}{update?.changedAt && <time dateTime={update.changedAt}>{new Date(update.changedAt).toLocaleString()}</time>}</span>
        </li>
      })}
    </ol>
  </div>
}

function OrderList({ orders }) {
  return <div className="orders-list">{orders.map((order) => <Link className="order-row" key={order._id} to={`/orders/${order._id}`}><div><strong>{order.orderNumber || order._id}</strong><span>{new Date(order.createdAt).toLocaleDateString()} · {order.paymentMethod === 'card' ? `Card · ${order.paymentStatus}` : 'Cash on delivery'}</span></div><OrderStatusBadge status={order.status} /><strong>{money(order.total)}</strong><FaArrowRight /></Link>)}</div>
}

export function Orders() {
  const { orders, error } = useMyOrders()
  return <section className="page-section section-wrap"><div className="page-title"><span className="eyebrow">From the kitchen to your door</span><h1>My orders<span className="title-dot">.</span></h1><p>All your past and present Peshawar Food House orders.</p></div>{error ? <p className="form-error form-error--box">{error}</p> : orders.length ? <OrderList orders={orders} /> : <div className="empty-state"><span className="empty-state__icon"><FaBoxOpen /></span><h2>No orders on the table yet</h2><p>Your next favourite is waiting.</p><Link to="/menu" className="button button--primary">Explore the menu</Link></div>}</section>
}

export function OrderDetails() {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    let timer
    const loadOrder = async () => {
      try {
        const { data } = await api.get(`/orders/${id}`)
        if (!active) return
        setOrder(data.order)
        setError('')
        if (!['delivered', 'cancelled'].includes(data.order.status)) timer = setTimeout(loadOrder, orderRefreshInterval)
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError))
      }
    }
    loadOrder()
    return () => { active = false; clearTimeout(timer) }
  }, [id])
  if (error) return <section className="page-section section-wrap"><p className="form-error form-error--box">{error}</p></section>
  if (!order) return <section className="page-section section-wrap"><p>Loading order details…</p></section>
  return <section className="page-section section-wrap"><div className="page-title"><span className="eyebrow">Order details</span><h1>{order.orderNumber || 'Your order'}<span className="title-dot">.</span></h1><p>Placed {new Date(order.createdAt).toLocaleString()}</p></div><div className="order-detail-card">
    <div className="order-detail-card__heading"><h2>Order status</h2><OrderStatusBadge status={order.status} /></div>
    <OrderTracking order={order} />
    <div className="order-detail-items">{order.items?.map((item) => <div className="summary-product" key={item._id}><img src={item.image || item.product?.image || '/food-placeholder.svg'} alt="" /><span>{item.name || item.product?.name}<small>{item.size ? `${item.size} · ` : ''}Qty {item.quantity}</small></span><strong>{money(item.price * item.quantity)}</strong></div>)}</div>
    <div className="summary-row"><span>Subtotal</span><span>{money(order.subtotal)}</span></div><div className="summary-row"><span>Delivery</span><span>{money(order.deliveryFee)}</span></div>
    <div className="summary-total"><span>Total</span><strong>{money(order.total)}</strong></div>
    <p className="order-payment-status">Payment: {order.paymentMethod === 'card' ? `Card · ${order.paymentStatus}` : 'Cash on delivery'}</p>
    <h3>Delivering to</h3><p>{order.customer?.name} · {order.customer?.phone}<br />{order.customer?.address}, {order.customer?.city}</p>
    {order.status === 'pending' && (order.paymentMethod !== 'card' || order.paymentStatus !== 'pending') && <button className="button button--outline" onClick={async () => { try { const { data } = await api.patch(`/orders/${order._id}/cancel`); setOrder(data.order) } catch (requestError) { setError(getErrorMessage(requestError)) } }}>Cancel order</button>}
  </div></section>
}

export function OrderSuccess() {
  const { state } = useLocation()
  const [searchParams] = useSearchParams()
  const { clearCart } = useStore()
  const orderId = searchParams.get('order')
  const accessToken = searchParams.get('access')
  const isCardReturn = searchParams.get('payment') === 'card'
  const paymentToken = searchParams.get('token') || (orderId ? readSessionValue(`pb_payment_return_${orderId}`) : '')
  const [order, setOrder] = useState(state?.order || null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(Boolean(orderId && (isCardReturn || accessToken || !state?.order)))
  const [refreshCount, setRefreshCount] = useState(0)
  const clearedOrderId = useRef('')
  const clearCartRef = useRef(clearCart)
  useEffect(() => { clearCartRef.current = clearCart }, [clearCart])

  useEffect(() => {
    let active = true
    let timer
    const loadOrder = async () => {
      setLoading(true)
      try {
        let response
        if (isCardReturn) {
          response = await api.post(`/orders/${orderId}/verify-payment`, { token: paymentToken })
        } else if (accessToken) {
          response = await api.get(`/orders/track/${orderId}`, { params: { token: accessToken } })
        } else if (state?.order) {
          response = { data: { order: state.order } }
        } else {
          response = await api.get(`/orders/${orderId}`)
        }
        if (!active) return
        setOrder(response.data.order)
        setError('')
        if (response.data.order.paymentStatus === 'paid' && clearedOrderId.current !== response.data.order._id) {
          clearedOrderId.current = response.data.order._id
          clearCartRef.current()
        }
        if ((accessToken || isCardReturn) && !['delivered', 'cancelled'].includes(response.data.order.status)) {
          timer = setTimeout(loadOrder, 30000)
        }
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError))
      } finally {
        if (active) setLoading(false)
      }
    }

    if (orderId && (isCardReturn || accessToken || !state?.order)) loadOrder()
    return () => { active = false; clearTimeout(timer) }
  }, [orderId, accessToken, paymentToken, isCardReturn, state?.order, refreshCount])

  if (!order && loading) return <section className="success-page"><div className="success-card"><span className="eyebrow">Order confirmation</span><h1>{isCardReturn ? 'Verifying payment…' : 'Loading order…'}</h1><p>We’re checking the latest status with the restaurant and payment provider.</p></div></section>
  if (!order) return <section className="page-section section-wrap"><div className="empty-state"><span className="empty-state__icon"><FaBoxOpen /></span><h1>{error ? 'We could not load this order.' : 'No order confirmation found.'}</h1><p>{error || 'Check your account orders or contact us if you need help.'}</p>{orderId && (isCardReturn || accessToken) && <button className="button button--outline" onClick={() => setRefreshCount((count) => count + 1)}>Try again</button>}<Link to="/menu" className="button button--primary">Back to the menu</Link></div></section>

  const paymentVerified = order.paymentMethod !== 'card' || order.paymentStatus === 'paid'
  const paymentFailed = order.paymentMethod === 'card' && order.paymentStatus === 'failed'
  const paymentPending = order.paymentMethod === 'card' && order.paymentStatus === 'pending'
  return <section className="success-page"><div className="success-card">
    <span className={`success-check${paymentPending || paymentFailed ? ' success-check--pending' : ''}`}>{paymentVerified ? <FaCheckCircle /> : <FaBoxOpen />}</span>
    <span className="eyebrow">{paymentFailed ? 'Payment not completed' : paymentPending ? 'Payment verification pending' : 'That’s dinner sorted'}</span>
    <h1>{paymentFailed ? 'Payment not completed.' : paymentPending ? 'Payment is being verified.' : 'Order received.'}</h1>
    <p>{paymentFailed ? 'Safepay did not confirm this payment. Your order was not sent to the kitchen and your cart has been kept.' : paymentPending ? 'We have not marked this payment as successful. Check again in a moment or contact the restaurant if your bank shows a charge.' : 'Thanks for choosing Peshawar Food House. We’ll update your order here as the restaurant progresses it.'}</p>
    <div className="success-order-number"><span>Order number</span><strong>{order.orderNumber}</strong></div>
    <div className="success-order-meta"><span>Delivering to<strong>{order.customer?.address}, {order.customer?.city}</strong></span><span>{order.paymentMethod === 'card' ? 'Card payment' : 'Payment on delivery'}<strong>{order.paymentMethod === 'card' ? order.paymentStatus : money(order.total)}</strong></span></div>
    <OrderTracking order={order} />
    <div className="success-order-items">{order.items?.map((item) => <div key={item._id}><span>{item.name}{item.size ? ` · ${item.size}` : ''} × {item.quantity}</span><strong>{money(item.price * item.quantity)}</strong></div>)}</div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {paymentPending && <button className="button button--outline button--full" disabled={loading} onClick={() => setRefreshCount((count) => count + 1)}>{loading ? 'Checking with Safepay…' : 'Check payment status again'}</button>}
    {paymentFailed && <Link to="/cart" className="button button--primary button--full">Return to your cart</Link>}
    {order.user && <Link to={`/orders/${order._id}`} className="button button--primary button--full">Follow your order <FaArrowRight /></Link>}
    {!order.user && paymentVerified && <p className="secure-note">Keep this tracking link to check updates. For assistance, contact {CONTACT_PHONE}.</p>}
    <Link to="/" className="success-home-link">Back to home</Link>
  </div></section>
}

export function AdminPage() {
  const [dashboard, setDashboard] = useState(null)
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')
  const [busyOrder, setBusyOrder] = useState('')
  useEffect(() => {
    Promise.all([api.get('/admin/dashboard'), api.get('/products?limit=100'), api.get('/admin/orders')])
      .then(([stats, menu, orderData]) => { setDashboard(stats.data); setProducts(menu.data.products || []); setOrders(orderData.data.orders || []) })
      .catch((requestError) => setError(getErrorMessage(requestError)))
  }, [])
  const updateStatus = async (orderId, status) => {
    setBusyOrder(orderId)
    try { const { data } = await api.patch(`/admin/orders/${orderId}/status`, { status }); setOrders((items) => items.map((item) => item._id === orderId ? data.order : item)) }
    catch (requestError) { setError(getErrorMessage(requestError)) }
    finally { setBusyOrder('') }
  }
  return <section className="page-section section-wrap admin-page"><div className="page-title"><span className="eyebrow">Peshawar Food House · Staff</span><h1>Kitchen dashboard<span className="title-dot">.</span></h1><p>Today’s service, at a glance.</p></div>{error && <p className="form-error form-error--box">{error} — Sign in with an admin account to access staff tools.</p>}<div className="admin-stats">{[{ label: 'Total revenue', value: dashboard ? money(dashboard.revenue) : '—' }, { label: 'Orders', value: dashboard?.orders ?? '—' }, { label: 'Customers', value: dashboard?.customers ?? '—' }, { label: 'Dishes', value: dashboard?.products ?? '—' }].map((stat) => <div className="admin-stat" key={stat.label}><span>{stat.label}</span><strong>{stat.value}</strong></div>)}</div><div className="admin-panel"><div className="account-section-heading"><h2>Recent orders</h2><span className="admin-status-legend">Update order status below</span></div>{orders.length ? <div className="admin-order-list">{orders.map((order) => <div className="admin-order-row" key={order._id}><div><strong>{order.orderNumber}</strong><span>{order.customer?.name} · {money(order.total)}</span></div><select value={order.status} disabled={busyOrder === order._id} onChange={(event) => updateStatus(order._id, event.target.value)}><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="preparing">Preparing</option><option value="out_for_delivery">Out for delivery</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></div>)}</div> : <p className="muted-copy">Orders will appear here once they’re placed.</p>}</div><div className="admin-panel"><div className="account-section-heading"><h2>Menu inventory</h2><span className="admin-status-legend">{products.length} items</span></div><div className="admin-product-list">{products.slice(0, 12).map((product) => <div className="admin-product-row" key={product._id}><span>{product.name}</span><strong>{money(product.price)}</strong><span className={product.available ? 'form-success' : 'form-error'}>{product.available ? 'Available' : 'Unavailable'}</span></div>)}</div><p className="muted-copy">Product, category, review and inquiry management APIs are available to staff accounts.</p></div></section>
}

export function LegalPage({ terms = false }) {
  return <section className="page-section section-wrap legal-page"><div className="page-title"><span className="eyebrow">The important bits</span><h1>{terms ? 'Terms & conditions' : 'Privacy policy'}<span className="title-dot">.</span></h1><p>Last updated December 2026</p></div><div className="legal-copy"><h2>{terms ? 'Ordering with us' : 'Your information, treated with care'}</h2><p>{terms ? 'By placing an order with Peshawar Food House, you agree to provide accurate contact and delivery details. Orders are subject to availability and are confirmed by our team before preparation.' : 'We use the details you provide to prepare and deliver your order, respond to messages, and maintain your account. We do not sell your personal information.'}</p><h2>{terms ? 'Payment and delivery' : 'What we collect'}</h2><p>{terms ? 'Cash on delivery is available. If Safepay hosted card checkout is enabled, the server verifies the payment before the kitchen can process the order. Delivery times are estimates and may change with weather, traffic or restaurant demand.' : 'We collect the contact, account and delivery details necessary to provide our restaurant services. Passwords are securely hashed and are never stored as plain text. Card details are entered on Safepay and are not stored by this restaurant.'}</p><h2>{terms ? 'Changes and cancellations' : 'Your choices and contact'}</h2><p>{terms ? 'An order may be cancelled while it is still pending, subject to its payment status. Once preparation has begun, please contact the restaurant directly to discuss a change.' : <>You may request an update to your account information or contact us about a privacy concern at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We retain only information needed to provide our services.</>}</p><p>Questions? <Link to="/contact">Get in touch with our team.</Link></p></div></section>
}

export function NotFound() {
  return <section className="not-found"><span className="eyebrow">We’ve lost our way</span><h1>404<span className="title-dot">.</span></h1><h2>This page isn’t on the menu.</h2><p>Let’s get you back to something delicious.</p><Link to="/" className="button button--primary">Take me home <FaArrowRight /></Link></section>
}
