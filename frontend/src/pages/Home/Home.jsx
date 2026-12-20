import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaArrowRight, FaClock, FaMapMarkerAlt, FaWhatsapp } from 'react-icons/fa';
import ProductCard from '../../components/menu/ProductCard';
import { products as demoProducts, categories } from '../../data/products';
import { CONTACT_ADDRESS, OPENING_HOURS, WHATSAPP_NUMBER } from '../../data/restaurant';
import api from '../../services/api';

const categoryImages = {
  Pizza: 'https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=700&q=85',
  Burgers: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=85',
  Sandwiches: 'https://images.unsplash.com/photo-1553909489-cd47e0ef937f?auto=format&fit=crop&w=700&q=85',
  Pasta: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=700&q=85',
};

function Home() {
  const [bestSellers, setBestSellers] = useState(demoProducts.filter((product) => product.featured).slice(0, 4));
  const [deals, setDeals] = useState(demoProducts.filter((product) => product.category === 'Deals').slice(0, 3));
  const [usingSamples, setUsingSamples] = useState(true);

  useEffect(() => {
    let active = true;

    api.get('/products')
      .then(({ data }) => {
        const liveProducts = Array.isArray(data) ? data : data.products;
        if (!active || !Array.isArray(liveProducts) || liveProducts.length === 0) return;

        const featured = liveProducts.filter((product) => product.isBestSeller || product.featured);
        const liveDeals = liveProducts.filter((product) => product.category === 'Deals').slice(0, 3);
        const preferred = [...featured, ...liveProducts.filter((product) => !featured.includes(product))]
        const demoFillers = demoProducts.filter((product) => !liveProducts.some((liveProduct) => liveProduct.name === product.name))
        const demoDealFillers = demoProducts.filter((product) => product.category === 'Deals' && !liveDeals.some((liveProduct) => liveProduct.name === product.name))
        setBestSellers([...preferred, ...demoFillers].slice(0, 4));
        setDeals([...liveDeals, ...demoDealFillers].slice(0, 3));
        setUsingSamples(liveProducts.length < 4 || liveDeals.length < 3);
      })
      .catch(() => {
        if (active) setUsingSamples(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const popularCategories = categories.filter((category) => category !== 'All dishes' && category !== 'Deals').slice(0, 4);

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-hero__content">
          <span className="eyebrow">Peshawar Food House</span>
          <h1>Big Flavours.<br />Bigger Happiness!</h1>
          <p>Freshly made favourites, generous portions, and a little Peshawar warmth in every bite.</p>
          <div className="home-hero__actions">
            <Link className="button button--primary" to="/menu">Explore Menu <FaArrowRight aria-hidden="true" /></Link>
            <Link className="button button--outline" to="/menu?category=Deals">See Today&apos;s Deals</Link>
          </div>
        </div>
        <div className="home-hero__image" role="img" aria-label="Freshly prepared pizza and fast-food favourites" />
      </section>

      <section className="home-section section-wrap">
        <div className="section-heading">
          <div><span className="eyebrow">House favourites</span><h2>Best Sellers</h2></div>
          <Link className="text-link" to="/menu">View full menu <FaArrowRight aria-hidden="true" /></Link>
        </div>
        <p className="demo-note">Menu prices are demo estimates in PKR.</p>
        {usingSamples && <p className="demo-note">Some items use the sample menu while the full live menu is unavailable.</p>}
        <div className="dish-grid home-product-grid">
          {bestSellers.map((product) => <ProductCard key={product._id || product.id || product.slug} product={product} />)}
        </div>
      </section>

      <section className="home-section home-section--cream">
        <div className="section-wrap">
          <div className="section-heading">
            <div><span className="eyebrow">Something for everyone</span><h2>Popular Categories</h2></div>
          </div>
          <div className="home-category-grid">
            {popularCategories.map((category) => (
              <Link className="home-category-card" key={category} to={`/menu?category=${encodeURIComponent(category)}`}>
                <img
                  src={categoryImages[category] || categoryImages.Pizza}
                  alt=""
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.onerror = null
                    event.currentTarget.src = '/food-placeholder.svg'
                  }}
                />
                <span>{category}</span>
                <FaArrowRight aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section section-wrap">
        <div className="section-heading">
          <div><span className="eyebrow">A good time to order</span><h2>Deals Made to Share</h2></div>
          <Link className="text-link" to="/menu?category=Deals">All deals <FaArrowRight aria-hidden="true" /></Link>
        </div>
        <div className="dish-grid home-deal-grid">
          {deals.map((product) => <ProductCard key={product._id || product.id || product.slug} product={product} deal />)}
        </div>
      </section>

      <section className="home-about">
        <div className="home-about__image" role="img" aria-label="A freshly prepared restaurant meal" />
        <div className="home-about__content">
          <span className="eyebrow">Made fresh, served with care</span>
          <h2>A little taste of Peshawar, made for sharing.</h2>
          <p>From crisp, golden favourites to generously topped pizzas, we make every order with fresh ingredients and the comfort of a meal made just right.</p>
          <Link className="button button--primary" to="/about">Our story <FaArrowRight aria-hidden="true" /></Link>
        </div>
      </section>

      <section className="home-visit section-wrap">
        <div>
          <span className="eyebrow">Come by or order in</span>
          <h2>We&apos;re ready when you are.</h2>
        </div>
        <div className="home-visit__details">
          <p><FaClock aria-hidden="true" /> {OPENING_HOURS}</p>
          <p><FaMapMarkerAlt aria-hidden="true" /> {CONTACT_ADDRESS}</p>
        </div>
        <a className="button button--primary" href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer">
          <FaWhatsapp aria-hidden="true" /> Order on WhatsApp
        </a>
      </section>
    </div>
  );
}

export default Home;
