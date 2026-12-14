import React, { useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useShop } from "../shop/ShopContext.jsx";

function StoreLayout() {
  const { pathname } = useLocation();
  return (
    <>
      <Header />
      {pathname !== "/" && (
        <div className="home-return-wrap">
          <Link className="home-return" to="/">
            ← Back to home
          </Link>
        </div>
      )}
      <Outlet />
      <Footer />
    </>
  );
}

function Header() {
  const { cart } = useShop();
  const [menu, setMenu] = useState(false),
    [search, setSearch] = useState(false),
    [term, setTerm] = useState("");
  const navigate = useNavigate(),
    count = cart.reduce((a, x) => a + x.qty, 0);
  function submitSearch(e) {
    e.preventDefault();
    navigate(`/shop?q=${encodeURIComponent(term.trim())}`);
    setSearch(false);
    setMenu(false);
  }
  return (
    <header className="header polished-header">
      <div className="announcement">
        <span>
          SAKI <i>·</i> BY WOMEN, FOR WOMEN
        </span>
        <span className="announcement-note">
          Thoughtful little things, chosen with care
        </span>
        <a href="https://wa.me/918919866952" target="_blank" rel="noreferrer">
          WhatsApp ordering <b>↗</b>
        </a>
      </div>
      <div className="head-top">
        <button
          className="icon-button mobile-only"
          onClick={() => setMenu(!menu)}
          aria-label="Toggle navigation"
        >
          {menu ? "×" : "☰"}
        </button>
        <Link className="brand" to="/">
          <img src="/logo.jpeg" alt="SAKI" />
          <span>
            SAKI<small>BY WOMEN, FOR WOMEN</small>
          </span>
        </Link>
        <nav className={menu ? "nav open" : "nav"}>
          {[
            ["Home", "/"],
            ["Shop", "/shop"],
            ["Collections", "/#collections"],
            ["Our story", "/about"],
            ["Contact", "/contact"],
          ].map(([n, l]) => (
            <NavLink
              onClick={() => setMenu(false)}
              key={n}
              to={l}
              className={({ isActive }) =>
                isActive && l !== "/#collections" ? "active" : ""
              }
            >
              {n}
            </NavLink>
          ))}
        </nav>
        <div className="head-actions">
          <button
            className="search-toggle"
            aria-label="Search products"
            onClick={() => setSearch(!search)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 5 5" />
            </svg>
          </button>
          <Link
            className="bag-link"
            to="/cart"
            aria-label={`Shopping bag, ${count} items`}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 8h14l1 13H4L5 8Z" />
              <path d="M9 9V6a3 3 0 0 1 6 0v3" />
            </svg>
            <span>Bag</span>
            {count > 0 && <i>{count}</i>}
          </Link>
          <Link className="admin-entry" to="/admin/login">
            Admin
          </Link>
        </div>
      </div>
      {search && (
        <form className="search-bar" onSubmit={submitSearch}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 5 5" />
          </svg>
          <input
            autoFocus
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search jewellery, accessories and gifts"
            aria-label="Search products"
          />
          <button type="submit">Search</button>
          <button
            className="search-close"
            type="button"
            onClick={() => setSearch(false)}
            aria-label="Close search"
          >
            ×
          </button>
        </form>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div>
        <img src="/logo.jpeg" />
        <p>
          Thoughtful little things,
          <br />
          for every woman.
        </p>
      </div>
      <div>
        <b>Explore</b>
        <Link to="/shop">Shop all</Link>
        <Link to="/about">Our story</Link>
        <Link to="/contact">Get in touch</Link>
      </div>
      <div>
        <b>Stay in the know</b>
        <p>Little notes, lovely finds and the occasional surprise.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            alert("You’re on the list. Thank you!");
          }}
        >
          <input type="email" placeholder="Your email address" required />
          <button>→</button>
        </form>
      </div>
      <div className="copyright">© 2026 SAKI · By Women, For Women.</div>
    </footer>
  );
}

export default StoreLayout;
