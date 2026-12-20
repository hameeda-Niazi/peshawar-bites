export const RESTAURANT_NAME = 'Peshawar Food House'
export const WHATSAPP_NUMBER = '923000000000'
export const CONTACT_PHONE = '+92 300 000 0000'
export const CONTACT_ADDRESS = 'Add your restaurant address, Peshawar, Pakistan'
export const CONTACT_EMAIL = 'hello@example.com'
export const OPENING_HOURS = 'Every day · 12:00 pm – 11:00 pm'

export const sampleReviews = [
  { name: 'Amina R.', text: 'The crispy chicken burger was packed with flavour, and the fries were still hot.', rating: 5 },
  { name: 'Bilal S.', text: 'We shared a pizza deal as a family. Generous portions and a lovely meal together.', rating: 5 },
  { name: 'Hira M.', text: 'The mint margarita and loaded fries are such a good combination.', rating: 5 },
]

export function createWhatsAppOrderUrl(items = [], total, customerName = '') {
  const name = typeof customerName === 'string' ? customerName.trim() : ''
  const orderTotal = total ?? items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0)
  const itemLines = items.length
    ? items.map((item) => {
      const size = item.size ? ` (${item.size})` : ''
      return `• ${item.name}${size} × ${item.quantity || 1} — PKR ${(Number(item.price || 0) * Number(item.quantity || 1)).toLocaleString('en-PK')}`
    }).join('\n')
    : 'I would like to ask about placing an order. Please share today’s availability and delivery options.'
  const message = [
    `Assalamu alaikum, ${RESTAURANT_NAME}!`,
    '',
    `Customer name: ${name || 'Please share your name'}`,
    '',
    items.length ? 'I would like to order:' : itemLines,
    ...(items.length ? [itemLines, '', `Estimated total: PKR ${Number(orderTotal).toLocaleString('en-PK')}`] : []),
    '',
    'Please confirm availability and delivery details. I understand menu prices are demo estimates.',
  ].join('\n')

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}
