import React, { useEffect, useState } from "react";
import { money } from "../../shop/ShopContext.jsx";

function ResourceManager({ kind }) {
  const [rows, setRows] = useState([]),
    [name, setName] = useState(""),
    [price, setPrice] = useState(""),
    [description, setDescription] = useState("");
  const endpoint = `/api/admin/${kind}`;
  async function load() {
    try {
      const r = await fetch(endpoint);
      if (r.ok) setRows(await r.json());
    } catch {}
  }
  useEffect(() => {
    load();
  }, [kind]);
  async function create(e) {
    e.preventDefault();
    const body =
      kind === "hampers"
        ? { name, price: Number(price), available: true }
        : { name, description };
    const r = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (r.ok) {
      setName("");
      setPrice("");
      setDescription("");
      load();
    } else alert((await r.json()).message || "Could not save.");
  }
  async function remove(id) {
    await fetch(`${endpoint}/${id}`, { method: "DELETE" });
    load();
  }
  async function toggle(row) {
    await fetch(`${endpoint}/${row.id || row._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ available: !row.available }),
    });
    load();
  }
  return (
    <div className="admin-panel resource-manager">
      <div className="panel-heading">
        <h2>{kind === "categories" ? "Collections" : "Hamper items"}</h2>
      </div>
      <form className="resource-form" onSubmit={create}>
        <input
          placeholder={
            kind === "categories" ? "Collection name" : "Hamper item name"
          }
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        {kind === "categories" ? (
          <input
            placeholder="Short description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        ) : (
          <input
            type="number"
            min="0"
            placeholder="Price in ₹"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        )}
        <button className="button olive">Add →</button>
      </form>
      {rows.map((row) => (
        <div className="resource-row" key={row.id || row._id}>
          <div>
            <b>{row.name}</b>
            {row.description && <small>{row.description}</small>}
            {kind === "hampers" && <small>{money(row.price)}</small>}
          </div>
          {kind === "hampers" && (
            <button onClick={() => toggle(row)}>
              {row.available ? "Available" : "Unavailable"}
            </button>
          )}
          <button onClick={() => remove(row.id || row._id)}>Remove</button>
        </div>
      ))}
      {!rows.length && <p className="muted">No {kind} added yet.</p>}
    </div>
  );
}

export default ResourceManager;
