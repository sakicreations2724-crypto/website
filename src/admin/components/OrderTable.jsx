import React from "react";
import { money } from "../../shop/ShopContext.jsx";

function OrderTable({ orders, reload }) {
  return (
    <div className="order-table">
      <div className="order-row table-head">
        <span>Order</span>
        <span>Customer</span>
        <span>Date</span>
        <span>Total</span>
        <span>Status</span>
      </div>
      {orders.length ? (
        orders.map((o) => (
          <div className="order-row" key={o._id || o.orderNumber}>
            <span>#{o.orderNumber}</span>
            <span>{o.customer?.name || "—"}</span>
            <span>
              {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : "—"}
            </span>
            <span>{money(o.total)}</span>
            <select
              value={o.status || "Pending"}
              onChange={async (e) => {
                await fetch(`/api/admin/orders/${o._id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ status: e.target.value }),
                });
                reload();
              }}
            >
              {[
                "Pending",
                "Processing",
                "Shipped",
                "Delivered",
                "Cancelled",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        ))
      ) : (
        <p className="empty">No orders yet — your first one is on its way.</p>
      )}
    </div>
  );
}

export default OrderTable;
