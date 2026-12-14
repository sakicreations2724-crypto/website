import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useShop, money } from "../shop/ShopContext.jsx";

function Cart() {
  const { cart, setCart } = useShop(),
    nav = useNavigate(),
    total = cart.reduce((n, p) => n + p.price * p.qty, 0);
  return (
    <main className="page">
      <div className="page-head">
        <span className="eyebrow">YOUR SAKI BAG</span>
        <h1>A few lovely things.</h1>
      </div>
      {cart.length ? (
        <div className="cart-layout">
          <div className="cart-list">
            {cart.map((p) => (
              <div className="cart-item" key={p.id}>
                <img src={p.image} />
                <div className="cart-info">
                  <h3>{p.name}</h3>
                  <small>{p.variant}</small>
                  <strong>{money(p.price)}</strong>
                  <button
                    className="remove"
                    onClick={() => setCart(cart.filter((x) => x.id !== p.id))}
                  >
                    Remove
                  </button>
                </div>
                <div className="quantity">
                  <button
                    onClick={() =>
                      setCart(
                        cart.map((x) =>
                          x.id === p.id
                            ? { ...x, qty: Math.max(1, x.qty - 1) }
                            : x,
                        ),
                      )
                    }
                  >
                    −
                  </button>
                  {p.qty}
                  <button
                    onClick={() =>
                      setCart(
                        cart.map((x) =>
                          x.id === p.id ? { ...x, qty: x.qty + 1 } : x,
                        ),
                      )
                    }
                  >
                    ＋
                  </button>
                </div>
              </div>
            ))}
          </div>
          <aside className="summary">
            <h3>Your little order</h3>
            <p>
              <span>Subtotal</span>
              <b>{money(total)}</b>
            </p>
            <p>
              <span>Delivery</span>
              <span>Calculated at checkout</span>
            </p>
            <hr />
            <p className="summary-total">
              <span>Total</span>
              <b>{money(total)}</b>
            </p>
            <button
              className="button olive wide"
              onClick={() => nav("/checkout")}
            >
              Continue to checkout →
            </button>
            <Link className="text-link" to="/shop">
              Keep browsing
            </Link>
          </aside>
        </div>
      ) : (
        <div className="empty-cart">
          <span>♡</span>
          <h2>Your bag is waiting for a little joy.</h2>
          <Link className="button olive" to="/shop">
            Explore the collection →
          </Link>
        </div>
      )}
    </main>
  );
}

export default Cart;
