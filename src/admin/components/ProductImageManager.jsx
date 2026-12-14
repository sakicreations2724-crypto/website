import React, { useEffect, useState } from "react";

function ProductImageManager({ products, reload }) {
  const [selected, setSelected] = useState(""),
    [busy, setBusy] = useState(false),
    [images, setImages] = useState([]);
  const product = products.find((p) => (p.id || p._id) === selected);
  useEffect(() => {
    if (!selected && products.length)
      setSelected(products[0].id || products[0]._id);
  }, [products, selected]);
  useEffect(() => setImages(product?.images || []), [selected, products]);
  async function upload(e) {
    e.preventDefault();
    const file = e.currentTarget.elements.file.files[0];
    if (!file || !product) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append("image", file);
      const up = await fetch("/api/admin/upload", {
          method: "POST",
          body: form,
        }),
        asset = await up.json();
      if (!up.ok) throw Error(asset.message || "Upload failed.");
      const next = [...images, { url: asset.url, publicId: asset.publicId }],
        r = await fetch(`/api/admin/products/${product.id || product._id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: asset.url, images: next }),
        });
      if (!r.ok)
        throw Error((await r.json()).message || "Product update failed.");
      setImages(next);
      reload();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy(false);
      e.currentTarget?.reset?.();
    }
  }
  async function remove(image) {
    try {
      if (image.publicId)
        await fetch(`/api/admin/upload/${encodeURIComponent(image.publicId)}`, {
          method: "DELETE",
        });
      const next = images.filter((x) => x !== image),
        cover = next[0]?.url || product.image;
      await fetch(`/api/admin/products/${product.id || product._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images: next, image: cover }),
      });
      setImages(next);
      reload();
    } catch {
      alert("Could not remove that image.");
    }
  }
  return (
    <div className="image-manager">
      <div className="panel-heading">
        <h3>Product images</h3>
        <select value={selected} onChange={(e) => setSelected(e.target.value)}>
          {products.map((p) => (
            <option value={p.id || p._id} key={p.id || p._id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <form className="resource-form" onSubmit={upload}>
        <input name="file" type="file" accept="image/*" required />
        <button className="button olive" disabled={busy}>
          {busy ? "Uploading…" : "Upload to Cloudinary"}
        </button>
      </form>
      <div className="image-thumbs">
        {images.map((image, i) => (
          <div key={image.publicId || image.url || i}>
            <img src={image.url} />
            <button onClick={() => remove(image)}>Remove</button>
          </div>
        ))}
      </div>
      <small className="muted">
        Cloudinary credentials are required for uploads.
      </small>
    </div>
  );
}

export default ProductImageManager;
