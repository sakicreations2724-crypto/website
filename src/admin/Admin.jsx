import React, { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { money, useShop } from "../shop/ShopContext.jsx";
import OrderTable from "./components/OrderTable.jsx";
import ProductImageManager from "./components/ProductImageManager.jsx";
import ResourceManager from "./components/ResourceManager.jsx";
import PasswordForm from "./components/PasswordForm.jsx";
import ConnectionsPanel from "./components/ConnectionsPanel.jsx";
import CollectionManager from "./components/CollectionManager.jsx";
import ContactSettingsForm from "./components/ContactSettingsForm.jsx";

function Admin() {
  const { categories, setCategories, setProducts: setShopProducts } = useShop();
  const [ok, setOk] = useState(false),
    [checking, setChecking] = useState(true),
    [info, setInfo] = useState(null),
    [tab, setTab] = useState("Overview"),
    [products, setProducts] = useState([]),
    [orders, setOrders] = useState([]),
    [show, setShow] = useState(false),
    [editing, setEditing] = useState(null),
    [selectedProductImage, setSelectedProductImage] = useState(null),
    [productImagePreview, setProductImagePreview] = useState(""),
    [productQuery, setProductQuery] = useState(""),
    [productCategory, setProductCategory] = useState("All categories");
  const load = () =>
    fetch("/api/admin/me")
      .then((r) => {
        if (r.ok) {
          setOk(true);
          return fetch("/api/admin/dashboard").then((x) => x.json());
        }
        throw Error();
      })
      .then((d) => {
        setInfo(d);
        setProducts(d.products || []);
        setShopProducts(d.products || []);
        setOrders(d.orders || []);
        setChecking(false);
      })
      .catch(() => {
        setOk(false);
        setChecking(false);
      });
  const loadCategories = () =>
    fetch("/api/categories")
      .then((response) => (response.ok ? response.json() : []))
      .then((items) => setCategories(items));
  useEffect(() => {
    load();
    loadCategories().catch(() => {});
  }, []);
  useEffect(() => {
    if (!selectedProductImage) {
      setProductImagePreview("");
      return;
    }
    const preview = URL.createObjectURL(selectedProductImage);
    setProductImagePreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [selectedProductImage]);
  if (checking)
    return <div className="admin-redirect">Checking studio access…</div>;
  if (!ok) return <Navigate to="/admin/login" replace />;
  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    location.href = "/admin/login";
  }
  async function save(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      body = Object.fromEntries(f);
    delete body.imageFile;
    body.price = Number(body.price);
    body.stock = Number(body.stock);
    body.featured = f.get("featured") === "on";
    body.pricePending = f.get("pricePending") === "on" || body.price <= 0;
    body.image = String(body.image || "").trim();
    let uploadedAsset;
    try {
      if (selectedProductImage) {
        const uploadForm = new FormData();
        uploadForm.append("image", selectedProductImage);
        const upload = await fetch("/api/admin/upload", {
          method: "POST",
          body: uploadForm,
        });
        const uploaded = await upload.json();
        if (!upload.ok)
          throw Error(uploaded.message || "Product image upload failed.");
        uploadedAsset = uploaded;
        body.image = uploaded.url;
        body.images = [
          { url: uploaded.url, publicId: uploaded.publicId || "" },
          ...(editing?.images || []).filter(
            (image) => image.url !== uploaded.url,
          ),
        ];
      } else if (!body.image && editing?.image) {
        body.image = editing.image;
      }
      if (!body.image && !editing)
        throw Error("Choose a product image or enter an image URL.");
      if (!body.images && (!editing || body.image !== editing.image)) {
        body.images = [
          { url: body.image, publicId: "" },
          ...(editing?.images || []).filter(
            (image) => image.url !== body.image,
          ),
        ];
      }
      const r = await fetch(
        editing
          ? `/api/admin/products/${editing.id || editing._id}`
          : "/api/admin/products",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (r.ok) {
        setShow(false);
        setEditing(null);
        setSelectedProductImage(null);
        load();
      } else throw Error((await r.json()).message || "Could not save product");
    } catch (error) {
      if (uploadedAsset)
        await fetch("/api/admin/upload", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(uploadedAsset),
        }).catch(() => {});
      alert(error.message || "Server unavailable");
    }
  }
  return (
    <main className="admin-page">
      <header>
        <Link to="/" className="admin-brand">
          <img src="/logo.jpeg" />{" "}
          <span>
            SAKI STUDIO<small>STORE MANAGEMENT</small>
          </span>
        </Link>
        <div className="admin-header-actions">
          <Link to="/" className="admin-home-button">
            ← Back to home
          </Link>
          <button onClick={logout} className="logout">
            Sign out ↗
          </button>
        </div>
      </header>
      <div className="admin-welcome">
        <span className="eyebrow">YOUR LITTLE SHOP</span>
        <h1>Good things are growing.</h1>
        <p>A thoughtful look at what’s happening at SAKI.</p>
      </div>
      <nav className="admin-tabs">
        {[
          "Overview",
          "Products",
          "Orders",
          "Categories",
          "Hampers",
          "Connections",
          "Settings",
        ].map((t) => (
          <button
            className={tab === t ? "selected" : ""}
            onClick={() => setTab(t)}
            key={t}
          >
            {t}
          </button>
        ))}
      </nav>
      {tab === "Overview" ? (
        <>
          <div className="stat-grid">
            {[
              ["Total products", info?.stats?.products ?? products.length],
              ["Total orders", info?.stats?.orders ?? orders.length],
              ["Total sales", money(info?.stats?.sales ?? 0)],
              ["Pending orders", info?.stats?.pending ?? 0],
              ["Low stock", info?.stats?.lowStock ?? 0],
            ].map((x) => (
              <div className="stat-card" key={x[0]}>
                <span>{x[0]}</span>
                <b>{x[1]}</b>
              </div>
            ))}
          </div>
          <div className="admin-panel">
            <div className="panel-heading">
              <h2>Recent orders</h2>
              <button onClick={() => setTab("Orders")}>View all →</button>
            </div>
            <OrderTable orders={orders.slice(0, 5)} reload={load} />
          </div>
        </>
      ) : tab === "Products" ? (
        <div className="admin-panel">
          <div className="panel-heading">
            <h2>Products</h2>
            <button
              className="button olive"
              onClick={() => {
                setEditing(null);
                setSelectedProductImage(null);
                setShow(true);
              }}
            >
              ＋ Add product
            </button>
          </div>
          <div className="admin-product-filters">
            <input
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
              placeholder="Search products"
              aria-label="Search products"
            />
            <select
              value={productCategory}
              onChange={(e) => setProductCategory(e.target.value)}
            >
              <option>All categories</option>
              {categories
                .filter((category) => category.active !== false)
                .map((category) => (
                  <option key={category.name}>{category.name}</option>
                ))}
            </select>
          </div>
          <div className="admin-product-list">
            {products
              .filter(
                (p) =>
                  (productCategory === "All categories" ||
                    p.category === productCategory) &&
                  p.name.toLowerCase().includes(productQuery.toLowerCase()),
              )
              .map((p) => (
                <div key={p.id || p._id}>
                  {p.image ? <img src={p.image} alt="" /> : <span>No image</span>}
                  <b>{p.name}</b>
                  <span>{p.category}</span>
                  <span>
                    {p.pricePending ? "Price pending" : money(p.price)}
                  </span>
                  <span>
                    {p.stockPending
                      ? "Stock to confirm"
                      : `${p.stock} in stock`}
                  </span>
                  <button
                    onClick={() => {
                      setEditing(p);
                      setShow(true);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    onClick={async () => {
                      if (confirm(`Delete ${p.name}?`)) {
                        const response = await fetch(`/api/admin/products/${p.id || p._id}`, {
                          method: "DELETE",
                        });
                        const result = await response.json();
                        if (!response.ok) {
                          alert(result.message || "Could not delete product.");
                          return;
                        }
                        if (result.cleanupWarnings?.length)
                          alert("The product was removed. Cloudinary cleanup is queued and will retry automatically.");
                        load();
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              ))}
          </div>
          <ProductImageManager products={products} reload={load} />
        </div>
      ) : tab === "Orders" ? (
        <div className="admin-panel">
          <div className="panel-heading">
            <h2>Orders</h2>
            <button onClick={load}>Refresh ↻</button>
          </div>
          <OrderTable orders={orders} reload={load} />
        </div>
      ) : tab === "Connections" ? (
        <ConnectionsPanel />
      ) : tab === "Settings" ? (
        <div className="admin-settings-grid">
          <PasswordForm />
          <ContactSettingsForm />
        </div>
      ) : tab === "Categories" ? (
        <CollectionManager onSaved={loadCategories} />
      ) : tab === "Hampers" ? (
        <ResourceManager kind={tab.toLowerCase()} />
      ) : (
        <div className="admin-panel">
          <p className="muted">Choose a section to manage the SAKI shop.</p>
        </div>
      )}
      {show && (
        <div className="modal-backdrop">
          <form className="product-modal" onSubmit={save}>
            <button
              type="button"
              className="modal-close"
              onClick={() => {
                setShow(false);
                setEditing(null);
                setSelectedProductImage(null);
              }}
            >
              ×
            </button>
            <span className="eyebrow">
              {editing ? "EDIT PRODUCT" : "ADD A LITTLE SOMETHING"}
            </span>
            <h2>{editing ? "Update product" : "New product"}</h2>
            <label>
              Product name
              <input name="name" defaultValue={editing?.name || ""} required />
            </label>
            <label>
              Choose product image
              <input
                name="imageFile"
                type="file"
                accept="image/*"
                onChange={(event) =>
                  setSelectedProductImage(event.target.files?.[0] || null)
                }
              />
              <small className="product-image-help">
                Saves to Cloudinary when configured, then stores the image URL
                with the product.
              </small>
            </label>
            {(productImagePreview || editing?.image) && (
              <img
                className="product-image-preview"
                src={productImagePreview || editing.image}
                alt="Selected product preview"
              />
            )}
            <label>
              Or image URL
              <input
                name="image"
                defaultValue={editing?.image || ""}
                placeholder="https://…"
              />
            </label>
            <label>
              Category
              <select
                name="category"
                defaultValue={
                  editing?.category ||
                  categories.find((category) => category.active !== false)
                    ?.name ||
                  ""
                }
              >
                {categories
                  .filter((category) => category.active !== false)
                  .map((category) => (
                    <option key={category.name}>{category.name}</option>
                  ))}
              </select>
            </label>
            <div className="form-two">
              <label>
                Price
                <input
                  type="number"
                  name="price"
                  min="0"
                  defaultValue={editing?.price || ""}
                />
              </label>
              <label>
                Stock
                <input
                  type="number"
                  name="stock"
                  min="0"
                  defaultValue={editing?.stock ?? 0}
                  required
                />
              </label>
            </div>
            <label className="radio">
              <input
                type="checkbox"
                name="pricePending"
                defaultChecked={!!editing?.pricePending}
              />{" "}
              Price needs confirmation (disable purchase)
            </label>
            <label>
              Description
              <textarea
                name="description"
                defaultValue={editing?.description || ""}
              />
            </label>
            <label className="radio">
              <input
                type="checkbox"
                name="featured"
                defaultChecked={!!editing?.featured}
              />{" "}
              Feature on homepage
            </label>
            <button className="button olive wide">Save product →</button>
          </form>
        </div>
      )}
    </main>
  );
}

export default Admin;
