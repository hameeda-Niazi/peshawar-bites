import { useState } from 'react'
import { FaClock, FaMapMarkerAlt, FaPaperPlane, FaPhoneAlt, FaWhatsapp } from 'react-icons/fa'
import { CONTACT_ADDRESS, CONTACT_EMAIL, CONTACT_PHONE, OPENING_HOURS, createWhatsAppOrderUrl } from '../../data/restaurant'
import api, { getErrorMessage } from '../../services/api'

const details = [
  { icon: <FaMapMarkerAlt aria-hidden="true" />, title: 'Address', value: CONTACT_ADDRESS },
  { icon: <FaPhoneAlt aria-hidden="true" />, title: 'Phone & email', value: `${CONTACT_PHONE} · ${CONTACT_EMAIL}` },
  { icon: <FaClock aria-hidden="true" />, title: 'Opening hours', value: OPENING_HOURS },
]

export default function Contact() {
  const [values, setValues] = useState({ name: '', email: '', phone: '', subject: '', message: '' })
  const [status, setStatus] = useState({ message: '', error: false })
  const [busy, setBusy] = useState(false)

  const setField = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setStatus({ message: '', error: false })
    try {
      await api.post('/contact', values)
      setStatus({ message: 'Thanks for getting in touch. Your message is with our team.', error: false })
      setValues({ name: '', email: '', phone: '', subject: '', message: '' })
    } catch (error) {
      setStatus({ message: getErrorMessage(error), error: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="contact-page contact-compact">
      <section className="contact-compact__intro section-wrap">
        <div>
          <span className="eyebrow">We&apos;re happy to help</span>
          <h1>Get in touch</h1>
          <p>Questions about the menu or planning a meal? Send us a note or message us on WhatsApp.</p>
        </div>
        <a className="button button--primary" href={createWhatsAppOrderUrl()} target="_blank" rel="noreferrer">
          <FaWhatsapp aria-hidden="true" /> Chat on WhatsApp
        </a>
      </section>

      <section className="section-wrap contact-compact__details">
        {details.map((item) => (
          <article className="contact-detail" key={item.title}>
            <span>{item.icon}</span>
            <div><h2>{item.title}</h2><p>{item.value}</p></div>
          </article>
        ))}
        <p className="contact-placeholder-note">Contact information is placeholder data. Replace it with verified restaurant details before launch.</p>
      </section>

      <section className="section-wrap contact-compact__form-wrap">
        <form className="contact-form" onSubmit={submit}>
          <span className="eyebrow">Send us a message</span>
          <h2>How can we help?</h2>
          <div className="form-grid">
            <label>Your name<input name="name" autoComplete="name" value={values.name} onChange={setField} required /></label>
            <label>Email address<input name="email" type="email" autoComplete="email" value={values.email} onChange={setField} required /></label>
            <label>Phone number <small>(optional)</small><input name="phone" type="tel" autoComplete="tel" value={values.phone} onChange={setField} /></label>
            <label>Subject<input name="subject" value={values.subject} onChange={setField} required /></label>
            <label className="form-grid__full">Your message<textarea name="message" rows="4" value={values.message} onChange={setField} required placeholder="Write us a note…" /></label>
          </div>
          {status.message && <p className={status.error ? 'form-error' : 'form-success'} role="status">{status.message}</p>}
          <button type="submit" className="button button--primary" disabled={busy}>
            {busy ? 'Sending…' : 'Send message'} <FaPaperPlane aria-hidden="true" />
          </button>
        </form>
      </section>
    </div>
  )
}
