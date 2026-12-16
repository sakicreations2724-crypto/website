import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useShop, money } from "../shop/ShopContext.jsx";

const ORDER_WHATSAPP_NUMBER = "919100770759";

function Checkout() {
  const { cart } = useShop(),
    total = cart.reduce((n, p) => n + p.price * p.qty, 0);
  const [error, setError] = useState(""),
    [submitting, setSubmitting] = useState(false);
  async function order(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const f = new FormData(e.currentTarget),
      customer = {
        name: String(f.get("name")).trim(),
        phone: String(f.get("phone")).trim(),
      },
      address = {
        line: String(f.get("address")).trim(),
        city: String(f.get("city")).trim(),
        pincode: String(f.get("pincode")).trim(),
      },
      items = cart.map((p) => ({
        product: p.id,
        name: p.name,
        image: p.image || p.images?.[0]?.url || "",
        variant: p.variant || "",
        quantity: p.qty,
        price: p.price,
        customExtras: p.customExtras || [],
        personalMessage: p.personalMessage || "",
      })),
      subtotal = items.reduce((n, p) => n + p.price * p.quantity, 0),
      details = items
        .map(
          (p) =>
            `• ${p.name}${p.variant ? ` (${p.variant})` : ""} × ${p.quantity} — ${money(p.price * p.quantity)}${p.personalMessage ? `\n  Note: ${p.personalMessage}` : ""}${p.image ? `\n  Photo: ${p.image}` : ""}`,
        )
        .join("\n"),
      message = `Hello SAKI! I would like to place this order:\n\n${details}\n\nSubtotal: ${money(subtotal)}\nDelivery: Please confirm\nTotal: ${money(subtotal)}\n\nName: ${customer.name}\nPhone: ${customer.phone}\nAddress: ${address.line}, ${address.city} - ${address.pincode}`;
    const tab = window.open("about:blank", "_blank");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customer, address, items }),
      });
      const result = await response.json();
      if (!response.ok)
        throw Error(result.message || "Could not save your order.");
      const whatsapp = `https://wa.me/${ORDER_WHATSAPP_NUMBER}?text=${encodeURIComponent(`${message}\n\nOrder reference: ${result.orderNumber}`)}`;
      if (tab) tab.location.href = whatsapp;
      else window.location.href = whatsapp;
    } catch (err) {
      tab?.close();
      setError(err.message || "Could not save your order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <main className="page">
      <div className="page-head">
        <span className="eyebrow">ALMOST YOURS</span>
        <h1>Your order, at a glance.</h1>
        <p>
          Review your items and delivery details, then continue on WhatsApp.
        </p>
      </div>
      {cart.length ? (
        <div className="cart-layout">
          <form className="checkout-form" onSubmit={order}>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <label>
              Your name
              <input name="name" autoComplete="name" required />
            </label>
            <label>
              Phone number
              <input
                name="phone"
                inputMode="tel"
                autoComplete="tel"
                pattern="[0-9+ ()-]{8,16}"
                required
              />
            </label>
            <label className="full">
              Delivery address
              <textarea
                name="address"
                autoComplete="street-address"
                rows="2"
                required
              />
            </label>
            <div className="form-two">
              <label>
                City
                <input name="city" autoComplete="address-level2" required />
              </label>
              <label>
                PIN code
                <input
                  name="pincode"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  pattern="[0-9]{6}"
                  required
                />
              </label>
            </div>
            <button className="button olive wide" disabled={submitting}>
              {submitting ? (
                "Saving your order…"
              ) : (
                <>
                  Continue to WhatsApp <b>↗</b>
                </>
              )}
            </button>
            <small className="checkout-note">
              Your order details will be sent to SAKI at 9100770759. No online
              payment is collected here.
            </small>
          </form>
          <aside className="summary">
            <h3>Billing details</h3>
            {cart.map((p, i) => (
              <p key={`${p.id}-${i}`}>
                <span>
                  {p.name}
                  {p.variant && (
                    <small className="bill-variant">{p.variant}</small>
                  )}
                  <small className="bill-variant">Qty {p.qty}</small>
                </span>
                <b>{money(p.price * p.qty)}</b>
              </p>
            ))}
            <hr />
            <p>
              <span>Subtotal</span>
              <b>{money(total)}</b>
            </p>
            <p>
              <span>Delivery</span>
              <span>Confirm on WhatsApp</span>
            </p>
            <hr />
            <p className="summary-total">
              <span>Estimated total</span>
              <b>{money(total)}</b>
            </p>
            <small>
              Delivery charges, if any, will be confirmed with you on WhatsApp.
            </small>
          </aside>
        </div>
      ) : (
        <div className="empty-cart">
          <h2>Your bag is empty.</h2>
          <Link to="/shop" className="button olive">
            Find a little something →
          </Link>
        </div>
      )}
    </main>
  );
}

export default Checkout;
