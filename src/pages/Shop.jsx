import React, { useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useShop } from "../shop/ShopContext.jsx";
import ProductCard from "../components/ProductCard.jsx";

function Shop({ categoryOverride } = {}) {
  const { products } = useShop();
  const { category } = useParams(),
    [params] = useSearchParams();
  const cat =
      categoryOverride ?? (category ? decodeURIComponent(category) : ""),
    query = (params.get("q") || "").trim().toLowerCase();
  const shown = products.filter(
    (p) =>
      (!cat || p.category === cat || p.hamperEligible?.includes(cat)) &&
      (!query ||
        `${p.name} ${p.category} ${p.description || ""}`
          .toLowerCase()
          .includes(query)),
  );
  const [filter, setFilter] = useState("All");
  return (
    <main className="page">
      <div className="page-head">
        <span className="eyebrow">THE SAKI COLLECTION</span>
        <h1>
          {cat ||
            (query
              ? `Search results for “${query}”`
              : "Little things, lovely days.")}
        </h1>
        <p>
          {query
            ? "Thoughtfully selected from the SAKI collection."
            : "Find something that feels a little like you."}
        </p>
      </div>
      <div className="shop-toolbar">
        <span>{shown.length} lovely finds</span>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option>All</option>
          <option>Price: Low to High</option>
          <option>Price: High to Low</option>
        </select>
      </div>
      <div className="product-grid">
        {[...shown]
          .sort((a, b) =>
            filter === "Price: Low to High"
              ? a.price - b.price
              : filter === "Price: High to Low"
                ? b.price - a.price
                : 0,
          )
          .map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
      </div>
      {shown.length === 0 && (
        <p className="empty">A new collection is on its way.</p>
      )}
    </main>
  );
}

export default Shop;
