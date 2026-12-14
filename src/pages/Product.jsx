import React, { useState } from "react";
import { useParams } from "react-router-dom";
import { useShop, money } from "../shop/ShopContext.jsx";
import ProductGallery from "../components/ProductGallery.jsx";

function Product() {
  const { id } = useParams(),
    { products, setCart } = useShop(),
    p = products.find((x) => x.id === id) || products[0],
    [qty, setQty] = useState(1),
    [variant, setVariant] = useState(p?.variant || ""),
    [colour, setColour] = useState(p?.colors?.[0] || "");
  if (!p) return null;
  const selected = p.variants?.find((v) => v.label === variant),
    unitPrice = selected?.price ?? p.price,
    pending = !!p.pricePending;
  function add() {
    if (pending) return;
    const item = {
      ...p,
      price: unitPrice,
      variant: `${variant}${colour ? ` · ${colour}` : ""}`,
      qty,
    };
    setCart((c) => [...c, item]);
    alert("Added to your bag.");
  }
  return (
    <main className="page product-detail">
      <div className="detail-image">
        {p.images?.length > 1 ? (
          <ProductGallery images={p.images} name={p.name} />
        ) : p.image ? (
          <img src={p.image} alt={p.name} />
        ) : (
          <div className="product-image-empty">Image not added</div>
        )}
      </div>
      <div className="detail-copy">
        <span className="eyebrow">{p.category}</span>
        <h1>{p.name}</h1>
        <p className="detail-price">
          {pending ? "Price to be confirmed" : money(unitPrice)}
          {p.variants?.length > 1 && <small> · select your set</small>}
        </p>
        <p>{p.description}</p>
        {p.variants?.length > 1 && (
          <label>
            Set option
            <select
              value={variant}
              onChange={(e) => setVariant(e.target.value)}
            >
              {p.variants.map((v) => (
                <option value={v.label} key={v.label}>
                  {v.label} — {money(v.price)}
                </option>
              ))}
            </select>
          </label>
        )}
        {p.colors?.length > 0 && (
          <label>
            Colour
            <select value={colour} onChange={(e) => setColour(e.target.value)}>
              {p.colors.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        )}
        {!pending && (
          <div className="quantity">
            <button onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
            {qty}
            <button onClick={() => setQty(qty + 1)}>＋</button>
          </div>
        )}
        {pending ? (
          <a
            className="button olive wide"
            target="_blank"
            rel="noreferrer"
            href={`https://wa.me/918919866952?text=${encodeURIComponent(`Hello SAKI, please confirm the price for ${p.name}.`)}`}
          >
            Ask for price on WhatsApp ↗
          </a>
        ) : (
          <button className="button olive wide" onClick={add}>
            Add to bag · {money(unitPrice * qty)}
          </button>
        )}
        <p className="stock">
          ✿{" "}
          {p.stockPending
            ? "Availability confirmed on WhatsApp"
            : p.stock > 0
              ? `${p.stock} in stock`
              : "Currently out of stock"}
        </p>
        <div className="detail-note">
          Thoughtfully packed · Made for gifting
        </div>
      </div>
    </main>
  );
}

export default Product;
