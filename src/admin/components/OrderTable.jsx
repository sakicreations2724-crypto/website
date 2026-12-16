import React, { useState } from "react";
import { money } from "../../shop/ShopContext.jsx";

function dateValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function OrderRow({ order: o, reload }) {
  const [status, setStatus] = useState(o.status || "Pending");
  const [orderDate, setOrderDate] = useState(dateValue(o.orderDate || o.createdAt));
  const [deliveryDate, setDeliveryDate] = useState(dateValue(o.deliveryDate));
  const [transactionId, setTransactionId] = useState(o.transactionId || "");
  const [items, setItems] = useState((o.items || []).map((item) => ({ ...item })));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/orders/${o._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, orderDate, transactionId, deliveryDate, items }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw Error(result.message || "Could not update the order.");
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="order-entry">
      <div className="order-row">
        <span>#{o.orderNumber}</span>
        <span>{o.customer?.name || "—"}</span>
        <span>{o.orderDate || o.createdAt ? new Date(o.orderDate || o.createdAt).toLocaleDateString() : "—"}</span>
        <span>{money(o.total)}</span>
        <span>{status}</span>
      </div>
      <details className="order-edit">
        <summary>Edit order</summary>
        <form onSubmit={save}>
          <div className="order-edit-fields">
            <label>Order date<input type="date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)} required /></label>
            <label>Transaction ID<input value={transactionId} onChange={(e) => setTransactionId(e.target.value)} maxLength={100} placeholder="Optional" /></label>
            <label>Delivery date<input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} /></label>
            <label>Status<select value={status} onChange={(e) => setStatus(e.target.value)}>{["Pending", "Processing", "Shipped", "Delivered", "Cancelled"].map((value) => <option key={value}>{value}</option>)}</select></label>
          </div>
          <div className="order-edit-items">
            <strong>Products</strong>
            {items.map((item, index) => (
              <div className="order-edit-item" key={`${item.product || item.name}-${index}`}>
                <label>Product<input value={item.name || ""} onChange={(e) => setItems((current) => current.map((x, i) => i === index ? { ...x, name: e.target.value } : x))} required /></label>
                <label>Variant<input value={item.variant || ""} onChange={(e) => setItems((current) => current.map((x, i) => i === index ? { ...x, variant: e.target.value } : x))} /></label>
                <label>Qty<input type="number" min="1" max="99" value={item.quantity || 1} onChange={(e) => setItems((current) => current.map((x, i) => i === index ? { ...x, quantity: Number(e.target.value) } : x))} required /></label>
                <label>Unit price<input type="number" min="0" step="0.01" value={item.price ?? 0} onChange={(e) => setItems((current) => current.map((x, i) => i === index ? { ...x, price: Number(e.target.value) } : x))} required /></label>
              </div>
            ))}
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button olive" disabled={saving}>{saving ? "Saving…" : "Save order"}</button>
        </form>
      </details>
    </div>
  );
}

function OrderTable({ orders, reload }) {
  return (
    <div className="order-table">
      <div className="order-row table-head">
        <span>Order</span><span>Customer</span><span>Date</span><span>Total</span><span>Status</span>
      </div>
      {orders.length ? orders.map((order) => <OrderRow key={order._id || order.orderNumber} order={order} reload={reload} />) : (
        <p className="empty">No orders yet — your first one is on its way.</p>
      )}
    </div>
  );
}

export default OrderTable;
