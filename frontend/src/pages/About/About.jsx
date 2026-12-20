import { FaHeart, FaLeaf, FaUsers } from 'react-icons/fa'
import { Link } from 'react-router-dom'

const values = [
  { icon: <FaLeaf aria-hidden="true" />, title: 'Fresh ingredients', text: 'Thoughtfully chosen ingredients, prepared fresh for every order.' },
  { icon: <FaHeart aria-hidden="true" />, title: 'Quality and taste', text: 'Careful preparation and generous flavour in every familiar favourite.' },
  { icon: <FaUsers aria-hidden="true" />, title: 'Made for sharing', text: 'A welcoming menu for easy meals with family and friends.' },
]

export default function About() {
  return (
    <div className="about-page about-compact">
      <section className="about-compact__intro section-wrap">
        <div className="about-compact__copy">
          <span className="eyebrow">Our story</span>
          <h1>Good food brings us together.</h1>
          <p>Peshawar Food House is a restaurant concept inspired by Peshawar&apos;s generous hospitality and the joy of sharing a satisfying meal.</p>
          <p>Our menu brings together pizzas, crispy burgers, shareable platters and comforting sides. We value fresh ingredients, thoughtful preparation and quality in every detail.</p>
          <small>Menu items and prices on this website are demo estimates. Please confirm restaurant details and availability before ordering.</small>
          <Link to="/menu" className="button button--primary">Explore the menu</Link>
        </div>
        <img
          src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1100&q=85"
          alt="A warm restaurant dining room ready to welcome guests"
          onError={(event) => {
            event.currentTarget.onerror = null
            event.currentTarget.src = '/food-placeholder.svg'
          }}
        />
      </section>

      <section className="about-compact__values">
        <div className="section-wrap">
          <div className="section-heading">
            <div><span className="eyebrow">What matters to us</span><h2>Our food philosophy</h2></div>
          </div>
          <div className="values-grid">
            {values.map((value) => (
              <article key={value.title}>
                <span>{value.icon}</span>
                <h3>{value.title}</h3>
                <p>{value.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
