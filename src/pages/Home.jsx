import React from "react";
import { Link } from "react-router-dom";
import { useShop } from "../shop/ShopContext.jsx";
import ProductCard from "../components/ProductCard.jsx";

function Home() {
  const { products, categories } = useShop();
  return (
    <>
      <section className="hero">
        <div className="hero-art" />
        <span className="sakura-bloom" aria-hidden="true">
          ✿
        </span>
        <div className="hero-copy">
          <span className="eyebrow">A LITTLE SOMETHING BEAUTIFUL</span>
          <h1>
            A Space
            <br />
            Made for <em>Her.</em>
          </h1>
          <p>
            Accessories, jewellery and
            <br className="desktop" /> thoughtful hampers for every woman.
          </p>
          <Link className="button olive" to="/shop">
            Shop now <b>→</b>
          </Link>
        </div>
        <div className="hero-badge">
          A little joy,
          <br />
          just for you <span>✿</span>
        </div>
      </section>
      <section className="section categories" id="collections">
        <div className="section-title">
          <span />
          <h2>Shop by Collection</h2>
          <span />
        </div>
        <div className="category-grid">
          {categories
            .filter((category) => category.active !== false)
            .map((category) => {
              const { name, description, icon, showIcon, image } = category;
              const p =
                products.find((x) => x.category === name) ||
                products.find((x) => x.hamperEligible?.includes(name));
              return (
                <Link
                  className="category-card"
                  to={`/category/${encodeURIComponent(name)}`}
                  key={name}
                >
                  {(image || p?.image) && (
                    <img
                      className="category-photo"
                      src={image || p.image}
                      alt=""
                      loading="lazy"
                    />
                  )}
                  <div className="category-copy">
                    {showIcon !== false && icon && (
                      <span className="cat-icon">{icon}</span>
                    )}
                    <h3>{name}</h3>
                    {description && <p>{description}</p>}
                  </div>
                  <span className="cat-arrow">↗</span>
                </Link>
              );
            })}
        </div>
      </section>
      <section className="section bestsellers">
        <div className="section-heading">
          <div>
            <span className="eyebrow">A FEW FAVOURITES</span>
            <h2>Loved little things</h2>
          </div>
          <Link to="/shop" className="text-link">
            Shop all <b>→</b>
          </Link>
        </div>
        <div className="product-grid">
          {products
            .filter((p) => p.featured)
            .slice(0, 4)
            .map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
        </div>
      </section>
      <section className="custom-promo">
        <div className="promo-stamp">
          MADE
          <br />
          WITH
          <br />
          LOVE <span>✿</span>
        </div>
        <div>
          <span className="eyebrow">THE ART OF GIFTING</span>
          <h2>
            Your Gift.
            <br />
            <em>Your Way.</em>
          </h2>
          <p>
            Choose from SAKI’s real collection and make a gift that feels like
            her.
          </p>
          <Link className="button" to="/hamper-builder">
            Build your hamper <b>→</b>
          </Link>
        </div>
        <div className="promo-photo" />
      </section>
      <section className="benefits">
        {[
          ["♧", "Fast Delivery"],
          ["↗", "WhatsApp Orders"],
          ["♙", "Thoughtful Gifting"],
          ["♡", "Here to Help"],
        ].map((x) => (
          <div key={x[1]}>
            <span>{x[0]}</span>
            {x[1]}
          </div>
        ))}
      </section>
    </>
  );
}

export default Home;
