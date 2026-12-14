import React, { useState } from "react";
import { useShop, money } from "../shop/ShopContext.jsx";

function HamperBuilder() {
  const { products, setCart } = useShop(),
    [selection, setSelection] = useState({}),
    [colour, setColour] = useState("Blush"),
    [message, setMessage] = useState("");
  const items = products.filter(
      (p) =>
        p.hamperEligible?.includes("Customisable Hampers") && !p.pricePending,
    ),
    chosen = Object.entries(selection)
      .map(([id, choice]) => {
        const p = items.find((x) => x.id === id),
          v = p?.variants?.find((x) => x.label === choice.variant);
        return p
          ? {
              p,
              qty: choice.qty,
              variant: choice.variant,
              unit: v?.price ?? p.price,
            }
          : null;
      })
      .filter(Boolean),
    total = chosen.reduce((n, x) => n + x.unit * x.qty, 0);
  function setItem(p, patch) {
    setSelection((v) => {
      const old = v[p.id] || { qty: 0, variant: p.variant };
      const next = { ...old, ...patch };
      if (next.qty <= 0) {
        const copy = { ...v };
        delete copy[p.id];
        return copy;
      }
      return { ...v, [p.id]: next };
    });
  }
  function add() {
    if (!chosen.length) return;
    const summary = chosen
      .map((x) => `${x.p.name} (${x.variant}) × ${x.qty}`)
      .join(", ");
    setCart((c) => [
      ...c,
      {
        id: `custom-hamper-${Date.now()}`,
        name: "Custom SAKI hamper",
        image: chosen[0].p.image,
        price: total,
        variant: `${colour} · ${summary}`,
        customExtras: chosen.map((item) => ({
          product: item.p.id,
          variant: item.variant,
          quantity: item.qty,
        })),
        personalMessage: message,
        qty: 1,
      },
    ]);
    alert("Your custom hamper is in the bag.");
  }
  return (
    <main className="page hamper-builder">
      <div className="page-head">
        <span className="eyebrow">MADE HER WAY</span>
        <h1>Build your hamper.</h1>
        <p>
          Choose from the real SAKI collection. Your total updates as you go.
        </p>
      </div>
      <div className="hamper-layout">
        <div className="hamper-items">
          {items.map((p) => {
            const value = selection[p.id] || { qty: 0, variant: p.variant },
              price =
                p.variants?.find((v) => v.label === value.variant)?.price ??
                p.price;
            return (
              <article className="hamper-item" key={p.id}>
                <img src={p.image} alt={p.name} />
                <div>
                  <span className="eyebrow">{p.category}</span>
                  <h3>{p.name}</h3>
                  {p.variants?.length > 1 && (
                    <select
                      value={value.variant}
                      onChange={(e) => setItem(p, { variant: e.target.value })}
                    >
                      {p.variants.map((v) => (
                        <option key={v.label} value={v.label}>
                          {v.label} · {money(v.price)}
                        </option>
                      ))}
                    </select>
                  )}
                  <b>{money(price)}</b>
                  <div className="quantity">
                    <button
                      type="button"
                      onClick={() => setItem(p, { qty: value.qty - 1 })}
                    >
                      −
                    </button>
                    {value.qty}
                    <button
                      type="button"
                      onClick={() => setItem(p, { qty: value.qty + 1 })}
                    >
                      ＋
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <aside className="summary hamper-summary">
          <h3>Your hamper</h3>
          {chosen.length ? (
            chosen.map((x) => (
              <p key={x.p.id}>
                <span>
                  {x.p.name} × {x.qty}
                  <small className="bill-variant">{x.variant}</small>
                </span>
                <b>{money(x.unit * x.qty)}</b>
              </p>
            ))
          ) : (
            <p>Choose a few lovely things to get started.</p>
          )}
          <label>
            Gift box colour
            <select value={colour} onChange={(e) => setColour(e.target.value)}>
              {["Blush", "Ivory", "Sage"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            A little note
            <input
              value={message}
              maxLength="100"
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Add a personal message"
            />
          </label>
          <hr />
          <p className="summary-total">
            <span>Items total</span>
            <b>{money(total)}</b>
          </p>
          <small>Delivery confirmed with you on WhatsApp.</small>
          <button
            className="button olive wide"
            disabled={!chosen.length}
            onClick={add}
          >
            Add hamper to bag →
          </button>
        </aside>
      </div>
    </main>
  );
}

export default HamperBuilder;
