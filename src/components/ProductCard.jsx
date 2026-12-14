import React from "react";
import { Link } from "react-router-dom";
import { useShop, money } from "../shop/ShopContext.jsx";

function ProductCard({ p }) {
  const { cart, setCart } = useShop();
  function add(e) {
    e.preventDefault();
    setCart((c) => {
      let f = c.find((x) => x.id === p.id && x.variant === p.variant);
      return f
        ? c.map((x) =>
            x.id === p.id && x.variant === p.variant
              ? { ...x, qty: x.qty + 1 }
              : x,
          )
        : [...c, { ...p, qty: 1 }];
    });
  }
  const from = p.variants?.length
    ? Math.min(...p.variants.map((v) => v.price))
    : p.price;
  return (
    <article className="product-card">
      <Link to={`/product/${p.id}`}>
        <div className="product-image">
          {p.image ? (
            <img src={p.image} alt={p.name} loading="lazy" />
          ) : (
            <div className="product-image-empty">Image not added</div>
          )}
          <span className="product-tag">
            {p.pricePending
              ? "PRICE PENDING"
              : p.featured
                ? "SAKI PICK"
                : p.category}
          </span>
        </div>
        <h3>{p.name}</h3>
        <p className="product-sub">{p.variant || p.category}</p>
        <div className="price">
          {p.pricePending
            ? "Price to be confirmed"
            : p.variants?.length
              ? `From ${money(from)}`
              : money(p.price)}
        </div>
      </Link>
      {p.pricePending ? (
        <button className="add-button pending-button" disabled>
          Price to be confirmed
        </button>
      ) : p.variants?.length > 1 ? (
        <Link className="add-button select-button" to={`/product/${p.id}`}>
          Choose set <span>→</span>
        </Link>
      ) : (
        <button className="add-button" onClick={add}>
          Add to bag <span>＋</span>
        </button>
      )}
    </article>
  );
}

export default ProductCard;
