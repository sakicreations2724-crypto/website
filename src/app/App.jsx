import React, { useEffect, useState } from "react";
import { Route, Routes } from "react-router-dom";
import {
  defaultCategories,
  initial,
  ShopContext,
} from "../shop/ShopContext.jsx";
import Intro from "../components/Intro.jsx";
import StoreLayout from "../components/StoreLayout.jsx";
import Home from "../pages/Home.jsx";
import Shop from "../pages/Shop.jsx";
import Category from "../pages/Category.jsx";
import Product from "../pages/Product.jsx";
import HamperBuilder from "../pages/HamperBuilder.jsx";
import Cart from "../pages/Cart.jsx";
import Checkout from "../pages/Checkout.jsx";
import About from "../pages/About.jsx";
import Contact from "../pages/Contact.jsx";
import AdminLogin from "../admin/AdminLogin.jsx";
import Admin from "../admin/Admin.jsx";

const localProducts = () => {
  try {
    if (localStorage.getItem("saki_catalog_version") !== "real-products-v1") {
      localStorage.setItem("saki_catalog_version", "real-products-v1");
      localStorage.setItem("saki_products", JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(localStorage.getItem("saki_products")) || initial;
  } catch {
    return initial;
  }
};
const localCategories = () => {
  try {
    return (
      JSON.parse(localStorage.getItem("saki_categories")) || defaultCategories
    );
  } catch {
    return defaultCategories;
  }
};
function App() {
  const [products, setProducts] = useState(localProducts),
    [categories, setCategories] = useState(localCategories),
    [cart, setCart] = useState(() =>
      JSON.parse(localStorage.getItem("saki_cart") || "[]"),
    ),
    [intro, setIntro] = useState(shouldShowIntro),
    [introExiting, setIntroExiting] = useState(false);
  useEffect(() => {
    localStorage.setItem("saki_cart", JSON.stringify(cart));
  }, [cart]);
  useEffect(() => {
    localStorage.setItem("saki_products", JSON.stringify(products));
  }, [products]);
  useEffect(() => {
    localStorage.setItem("saki_categories", JSON.stringify(categories));
  }, [categories]);
  useEffect(() => {
    fetch("/api/products")
      .then((r) => (r.ok ? r.json() : null))
      .then((v) => {
        if (Array.isArray(v) && v.length)
          setProducts(v.map((x) => ({ ...x, id: x._id || x.id })));
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data)) setCategories(data);
      })
      .catch(() => {});
  }, []);
  const value = {
    products,
    setProducts,
    categories,
    setCategories,
    cart,
    setCart,
  };
  function leaveIntro() {
    if (introExiting) return;
    setIntroExiting(true);
    window.setTimeout(() => setIntro(false), 650);
  }
  return (
    <ShopContext.Provider value={value}>
      <div className={`app-shell${intro ? " intro-playing" : ""}`}>
        <div className={`app-content${introExiting ? " is-visible" : ""}`}>
          <Routes>
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/*" element={<Admin />} />
            <Route element={<StoreLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/category/:category" element={<Category />} />
              <Route path="/product/:id" element={<Product />} />
              <Route path="/hamper-builder" element={<HamperBuilder />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="*" element={<Shop />} />
            </Route>
          </Routes>
        </div>
        {intro && <Intro enter={leaveIntro} exiting={introExiting} />}
      </div>
    </ShopContext.Provider>
  );
}

function shouldShowIntro() {
  return window.location.pathname === "/";
}

export default App;
