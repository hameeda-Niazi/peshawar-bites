import { useCallback, useEffect, useState } from 'react'
import { FaChartLine, FaClipboardList, FaEnvelope, FaPlus, FaStar, FaTags, FaTicketAlt, FaUsers, FaUtensils } from 'react-icons/fa'
import api, { getErrorMessage } from '../../services/api'

const money = (amount) => `PKR ${Number(amount || 0).toLocaleString('en-PK')}`
const emptyDish = { name: '', category: '', price: '', oldPrice: '', description: '', ingredients: '', image: '', vegetarian: false, spicyLevel: 0, available: true, featured: false }
const emptyCoupon = { code: '', discountPercent: 10, minimumSubtotal: 0 }
const sections = [
  { id: 'overview', label: 'Overview', icon: <FaChartLine /> },
  { id: 'orders', label: 'Orders', icon: <FaClipboardList /> },
  { id: 'menu', label: 'Menu', icon: <FaUtensils /> },
  { id: 'categories', label: 'Categories', icon: <FaTags /> },
  { id: 'customers', label: 'Customers', icon: <FaUsers /> },
  { id: 'reviews', label: 'Reviews', icon: <FaStar /> },
  { id: 'messages', label: 'Messages', icon: <FaEnvelope /> },
  { id: 'coupons', label: 'Coupons', icon: <FaTicketAlt /> },
]

export default function Admin() {
  const [section, setSection] = useState('overview')
  const [dashboard, setDashboard] = useState(null)
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [customers, setCustomers] = useState([])
  const [reviews, setReviews] = useState([])
  const [messages, setMessages] = useState([])
  const [coupons, setCoupons] = useState([])
  const [dishForm, setDishForm] = useState(emptyDish)
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' })
  const [couponForm, setCouponForm] = useState(emptyCoupon)
  const [editingDish, setEditingDish] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const loadData = useCallback(async () => {
    try {
      const [dashboardResponse, orderResponse, productResponse, categoryResponse, customerResponse, reviewResponse, contactResponse, couponResponse] = await Promise.all([
        api.get('/admin/dashboard'), api.get('/admin/orders'), api.get('/products?limit=100'),
        api.get('/categories'), api.get('/admin/customers'), api.get('/reviews/manage'), api.get('/contact'), api.get('/coupons'),
      ])
      setDashboard(dashboardResponse.data)
      setOrders(orderResponse.data.orders || [])
      setProducts(productResponse.data.products || [])
      setCategories(categoryResponse.data.categories || [])
      setCustomers(customerResponse.data.customers || [])
      setReviews(reviewResponse.data.reviews || [])
      setMessages(contactResponse.data.messages || [])
      setCoupons(couponResponse.data.coupons || [])
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => active && loadData())
    return () => { active = false }
  }, [loadData])

  const runAction = async (action, success) => {
    setBusy(true)
    setError('')
    setNotice('')
    try { await action(); setNotice(success); await loadData(); return true }
    catch (requestError) { setError(getErrorMessage(requestError)); return false }
    finally { setBusy(false) }
  }
  const updateOrder = (orderId, status, riderName) => runAction(() => api.patch(`/admin/orders/${orderId}/status`, { status, riderName }), 'Order status updated.')
  const saveDish = (event) => {
    event.preventDefault()
    const body = { ...dishForm, price: Number(dishForm.price), oldPrice: dishForm.oldPrice ? Number(dishForm.oldPrice) : undefined }
    runAction(() => editingDish ? api.put(`/products/${editingDish}`, body) : api.post('/products', body), editingDish ? 'Dish updated.' : 'Dish added to the menu.')
      .then((saved) => { if (saved) { setDishForm(emptyDish); setEditingDish('') } })
  }
  const editDish = (dish) => {
    setDishForm({ ...emptyDish, ...dish, price: String(dish.price), oldPrice: dish.oldPrice ? String(dish.oldPrice) : '' })
    setEditingDish(dish._id)
    setSection('menu')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const addCategory = (event) => {
    event.preventDefault()
    runAction(() => api.post('/categories', categoryForm), 'Category created.')
      .then((saved) => { if (saved) setCategoryForm({ name: '', description: '' }) })
  }
  const addCoupon = (event) => {
    event.preventDefault()
    runAction(() => api.post('/coupons', {
      ...couponForm,
      code: couponForm.code.toUpperCase(),
      discountPercent: Number(couponForm.discountPercent),
      minimumSubtotal: Number(couponForm.minimumSubtotal),
    }), 'Coupon created.')
      .then((saved) => { if (saved) setCouponForm(emptyCoupon) })
  }
  const toggleCustomer = (customer) => runAction(() => api.patch(`/admin/customers/${customer._id}`, { active: !customer.active }), `Customer ${customer.active ? 'disabled' : 'reactivated'}.`)
  const toggleReview = (review) => runAction(() => api.patch(`/reviews/${review._id}`, { approved: !review.approved }), `Review ${review.approved ? 'hidden' : 'approved'}.`)
  const setMessageStatus = (message, status) => runAction(() => api.patch(`/contact/${message._id}`, { status }), 'Inquiry updated.')

  return <section className="page-section section-wrap admin-page">
    <div className="page-title"><span className="eyebrow">Peshawar Food House · Staff</span><h1>Kitchen dashboard<span className="title-dot">.</span></h1><p>Today’s service, at a glance.</p></div>
    {error && <p className="form-error form-error--box" role="alert">{error} — Sign in with an active admin account and ensure the restaurant service is running.</p>}
    {notice && <p className="form-success" role="status">{notice}</p>}
    <div className="admin-tabs" role="tablist" aria-label="Admin dashboard sections">{sections.map((item) => <button key={item.id} className={section === item.id ? 'is-selected' : ''} onClick={() => setSection(item.id)} role="tab" aria-selected={section === item.id}>{item.icon}{item.label}</button>)}</div>
    {section === 'overview' && <><div className="admin-stats">{[{ label: 'Sales · delivered orders', value: money(dashboard?.revenue) }, { label: 'All orders', value: dashboard?.orders ?? '—' }, { label: 'Customers', value: dashboard?.customers ?? '—' }, { label: 'Dishes on menu', value: dashboard?.products ?? '—' }].map((stat) => <div className="admin-stat" key={stat.label}><span>{stat.label}</span><strong>{stat.value}</strong></div>)}</div><div className="admin-overview-grid"><div className="admin-panel"><div className="account-section-heading"><h2>Monthly sales</h2><span className="admin-status-legend">Last six months</span></div><div className="revenue-chart">{(dashboard?.monthly || []).map((month) => { const max = Math.max(...(dashboard?.monthly || []).map((item) => item.revenue), 1); return <div className="revenue-chart__bar" key={`${month._id.year}-${month._id.month}`}><span style={{ height: `${Math.max(4, month.revenue / max * 100)}%` }} title={money(month.revenue)} /><small>{new Date(month._id.year, month._id.month - 1).toLocaleString('en', { month: 'short' })}</small></div> })}{!dashboard?.monthly?.length && <p className="muted-copy">Delivered orders will build your sales chart here.</p>}</div></div><div className="admin-panel"><div className="account-section-heading"><h2>Popular dishes</h2></div>{(dashboard?.popular || []).map((dish, index) => <div className="popular-dish" key={dish._id}><span>{String(index + 1).padStart(2, '0')}</span><strong>{dish.name}</strong><small>{dish.quantity} sold</small></div>)}{!dashboard?.popular?.length && <p className="muted-copy">Order activity will appear here.</p>}<div className="account-section-heading"><h2>Order status</h2></div>{(dashboard?.statusOverview || []).map((item) => <div className="popular-dish" key={item._id}><strong>{item._id.replaceAll('_', ' ')}</strong><small>{item.count} orders</small></div>)}</div></div><div className="admin-panel"><div className="account-section-heading"><h2>Recent orders</h2><button className="clear-filters" onClick={() => setSection('orders')}>Manage orders →</button></div><OrderTable orders={orders.slice(0, 5)} updateOrder={updateOrder} busy={busy} /></div></>}
    {section === 'orders' && <div className="admin-panel"><div className="account-section-heading"><h2>All orders</h2><span className="admin-status-legend">{orders.length} total</span></div><OrderTable orders={orders} updateOrder={updateOrder} busy={busy} /></div>}
    {section === 'menu' && <><form className="admin-panel admin-edit-form" onSubmit={saveDish}><div className="account-section-heading"><h2>{editingDish ? 'Edit dish' : 'Add a dish'}</h2>{editingDish && <button className="clear-filters" type="button" onClick={() => { setEditingDish(''); setDishForm(emptyDish) }}>Cancel editing</button>}</div><div className="form-grid"><label>Dish name<input value={dishForm.name} onChange={(event) => setDishForm({ ...dishForm, name: event.target.value })} required /></label><label>Category<input list="admin-category-list" value={dishForm.category} onChange={(event) => setDishForm({ ...dishForm, category: event.target.value })} required /><datalist id="admin-category-list">{categories.map((category) => <option key={category._id} value={category.name} />)}</datalist></label><label>Price (PKR)<input type="number" min="0" value={dishForm.price} onChange={(event) => setDishForm({ ...dishForm, price: event.target.value })} required /></label><label>Original price (PKR)<input type="number" min="0" value={dishForm.oldPrice} onChange={(event) => setDishForm({ ...dishForm, oldPrice: event.target.value })} /></label><label className="form-grid__full">Short description<textarea rows="2" value={dishForm.description} onChange={(event) => setDishForm({ ...dishForm, description: event.target.value })} required /></label><label className="form-grid__full">Ingredients<input value={dishForm.ingredients} onChange={(event) => setDishForm({ ...dishForm, ingredients: event.target.value })} /></label><label className="form-grid__full">Food image URL<input type="url" value={dishForm.image} onChange={(event) => setDishForm({ ...dishForm, image: event.target.value })} required /></label><label>Spice level<select value={dishForm.spicyLevel} onChange={(event) => setDishForm({ ...dishForm, spicyLevel: Number(event.target.value) })}><option value="0">No heat</option><option value="1">Mild</option><option value="2">Medium</option><option value="3">Hot</option></select></label><label className="admin-checkbox"><input type="checkbox" checked={dishForm.vegetarian} onChange={(event) => setDishForm({ ...dishForm, vegetarian: event.target.checked })} /> Vegetarian</label><label className="admin-checkbox"><input type="checkbox" checked={dishForm.available} onChange={(event) => setDishForm({ ...dishForm, available: event.target.checked })} /> Available</label><label className="admin-checkbox"><input type="checkbox" checked={dishForm.featured} onChange={(event) => setDishForm({ ...dishForm, featured: event.target.checked })} /> Featured</label></div><button className="button button--primary" disabled={busy}>{editingDish ? 'Save dish' : 'Add dish'} <FaPlus /></button></form><div className="admin-panel"><div className="account-section-heading"><h2>Menu inventory</h2><span className="admin-status-legend">{products.length} active items</span></div><div className="admin-product-list">{products.map((dish) => <div className="admin-product-row admin-menu-row" key={dish._id}><span>{dish.name}<small>{dish.category}</small></span><strong>{money(dish.price)}</strong><span className={dish.available ? 'form-success' : 'form-error'}>{dish.available ? 'Available' : 'Unavailable'}</span><button className="admin-action-link" onClick={() => editDish(dish)}>Edit</button><button className="admin-action-link admin-action-link--danger" onClick={() => window.confirm(`Remove ${dish.name} from the menu?`) && runAction(() => api.delete(`/products/${dish._id}`), 'Dish removed.')}>Remove</button></div>)}</div></div></>}
    {section === 'categories' && <><form className="admin-panel category-admin-form" onSubmit={addCategory}><div className="account-section-heading"><h2>Add a category</h2></div><div className="form-grid"><label>Category name<input value={categoryForm.name} onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })} required /></label><label>Description<input value={categoryForm.description} onChange={(event) => setCategoryForm({ ...categoryForm, description: event.target.value })} /></label></div><button className="button button--primary" disabled={busy}>Add category <FaPlus /></button></form><div className="admin-panel"><div className="account-section-heading"><h2>Menu categories</h2></div>{categories.map((category) => <div className="admin-product-row admin-category-row" key={category._id}><span>{category.name}<small>{category.description}</small></span><button className="admin-action-link" onClick={() => { const name = window.prompt('New category name', category.name); if (name?.trim()) runAction(() => api.put(`/categories/${category._id}`, { name }), 'Category updated.') }}>Rename</button><button className="admin-action-link admin-action-link--danger" onClick={() => window.confirm(`Remove ${category.name}?`) && runAction(() => api.delete(`/categories/${category._id}`), 'Category removed.')}>Remove</button></div>)}</div></>}
    {section === 'customers' && <div className="admin-panel"><div className="account-section-heading"><h2>Customer accounts</h2><span className="admin-status-legend">{customers.length} customers</span></div>{customers.map((customer) => <div className="admin-product-row admin-customer-row" key={customer._id}><span>{customer.name}<small>{customer.email} · {customer.phone || 'No phone on file'}</small></span><span>{new Date(customer.createdAt).toLocaleDateString()}</span><button className="admin-action-link" onClick={() => toggleCustomer(customer)}>{customer.active ? 'Disable account' : 'Reactivate'}</button></div>)}</div>}
    {section === 'reviews' && <div className="admin-panel"><div className="account-section-heading"><h2>Guest reviews</h2><span className="admin-status-legend">{reviews.length} reviews</span></div>{reviews.map((review) => <div className="admin-review-row" key={review._id}><div><strong>{review.product?.name || 'Dish review'}</strong><span>{review.user?.name} · {review.rating}/5</span><p>{review.comment}</p></div><span className={review.approved ? 'form-success' : 'form-error'}>{review.approved ? 'Published' : 'Needs review'}</span><button className="admin-action-link" onClick={() => toggleReview(review)}>{review.approved ? 'Hide' : 'Publish'}</button><button className="admin-action-link admin-action-link--danger" onClick={() => window.confirm('Delete this review?') && runAction(() => api.delete(`/reviews/${review._id}`), 'Review removed.')}>Delete</button></div>)}</div>}
    {section === 'messages' && <div className="admin-panel"><div className="account-section-heading"><h2>Guest messages</h2><span className="admin-status-legend">{messages.length} inquiries</span></div>{messages.map((message) => <div className="admin-message-row" key={message._id}><div><strong>{message.subject}</strong><span>{message.name} · {message.email}{message.phone ? ` · ${message.phone}` : ''}</span><p>{message.message}</p></div><select value={message.status} onChange={(event) => setMessageStatus(message, event.target.value)}><option value="new">New</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option></select></div>)}</div>}
    {section === 'coupons' && <><form className="admin-panel category-admin-form" onSubmit={addCoupon}><div className="account-section-heading"><h2>Create a discount</h2></div><div className="form-grid"><label>Coupon code<input value={couponForm.code} onChange={(event) => setCouponForm({ ...couponForm, code: event.target.value.toUpperCase() })} required /></label><label>Discount (%)<input type="number" min="1" max="100" value={couponForm.discountPercent} onChange={(event) => setCouponForm({ ...couponForm, discountPercent: event.target.value })} required /></label><label>Minimum subtotal (PKR)<input type="number" min="0" value={couponForm.minimumSubtotal} onChange={(event) => setCouponForm({ ...couponForm, minimumSubtotal: event.target.value })} required /></label></div><button className="button button--primary" disabled={busy}>Create coupon <FaPlus /></button></form><div className="admin-panel"><div className="account-section-heading"><h2>Discount codes</h2></div>{coupons.map((coupon) => <div className="admin-coupon-row" key={coupon._id}><div><strong>{coupon.code}</strong><span>{coupon.discountPercent}% off · Min. {money(coupon.minimumSubtotal)} · Used {coupon.uses} times</span></div><button className="admin-action-link" onClick={() => runAction(() => api.put(`/coupons/${coupon._id}`, { active: !coupon.active }), `Coupon ${coupon.active ? 'paused' : 'activated'}.`)}>{coupon.active ? 'Pause' : 'Activate'}</button><button className="admin-action-link admin-action-link--danger" onClick={() => window.confirm(`Delete ${coupon.code}?`) && runAction(() => api.delete(`/coupons/${coupon._id}`), 'Coupon deleted.')}>Delete</button></div>)}</div></>}
  </section>
}

function OrderTable({ orders, updateOrder, busy }) {
  const [riderNames, setRiderNames] = useState({})
  const statuses = [
    ['pending', 'Pending'],
    ['confirmed', 'Confirmed'],
    ['preparing', 'Preparing'],
    ['ready_for_pickup', 'Ready for pickup'],
    ['rider_assigned', 'Rider assigned'],
    ['out_for_delivery', 'Out for delivery'],
    ['delivered', 'Delivered'],
    ['cancelled', 'Cancelled'],
  ]

  return <div className="admin-order-list">{orders.map((order) => {
    const cardPaymentPending = order.paymentMethod === 'card' && order.paymentStatus !== 'paid'
    const canAssignRider = ['ready_for_pickup', 'rider_assigned'].includes(order.status) && !cardPaymentPending
    const riderName = riderNames[order._id] ?? order.assignedRider ?? ''
    return <div className="admin-order-row" key={order._id}>
      <div>
        <strong>{order.orderNumber}</strong>
        <span>{order.customer?.name} · {order.customer?.phone} · {money(order.total)}</span>
        <small>{order.items?.map((item) => `${item.name}${item.size ? ` (${item.size})` : ''} ×${item.quantity}`).join(', ')}</small>
        <small>Payment: {order.paymentMethod === 'card' ? `Card · ${order.paymentStatus}` : 'Cash on delivery'}{order.assignedRider ? ` · Rider: ${order.assignedRider}` : ''}</small>
      </div>
      <div className="admin-order-controls">
        <select value={order.status} disabled={busy || cardPaymentPending || ['delivered', 'cancelled'].includes(order.status)} onChange={(event) => updateOrder(order._id, event.target.value)} aria-label={`Update status for ${order.orderNumber}`}>
          {statuses.filter(([value]) => value !== 'rider_assigned' || order.status === 'rider_assigned').map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
        <div className="admin-rider-control">
          <input value={riderName} onChange={(event) => setRiderNames({ ...riderNames, [order._id]: event.target.value })} placeholder="Rider name" aria-label={`Rider for ${order.orderNumber}`} disabled={!canAssignRider || busy} />
          <button type="button" className="admin-action-link" disabled={!canAssignRider || busy || riderName.trim().length < 2} onClick={() => updateOrder(order._id, 'rider_assigned', riderName)}>Assign rider</button>
        </div>
      </div>
    </div>
  })}{!orders.length && <p className="muted-copy">No orders to show yet.</p>}</div>
}
