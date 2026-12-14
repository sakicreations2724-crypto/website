import React, { useEffect, useState } from "react";

const emptyForm = {
  name: "",
  description: "",
  image: "",
  icon: "✿",
  showIcon: true,
};

function CollectionManager({ onSaved }) {
  const [collections, setCollections] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState("");

  async function load() {
    const response = await fetch("/api/admin/categories");
    if (response.ok) setCollections(await response.json());
  }

  useEffect(() => {
    load().catch(() => setError("Could not load collections."));
  }, []);

  useEffect(() => {
    if (!selectedFile) {
      setFilePreview("");
      return;
    }
    const previewUrl = URL.createObjectURL(selectedFile);
    setFilePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedFile]);

  function startNew() {
    setError("");
    setEditingId(null);
    setForm(emptyForm);
    setSelectedFile(null);
    setFormOpen(true);
  }

  function startEdit(collection) {
    setError("");
    setEditingId(collection.id || collection._id);
    setSelectedFile(null);
    setForm({
      name: collection.name || "",
      description: collection.description || "",
      image: collection.image || "",
      imagePublicId: collection.imagePublicId || "",
      icon: collection.icon || "",
      showIcon: collection.showIcon !== false,
    });
    setFormOpen(true);
  }

  function updateField(event) {
    const { name, value, checked, type } = event.target;
    if (name === "image") setSelectedFile(null);
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
      ...(name === "image" && value !== current.image
        ? { imagePublicId: "" }
        : {}),
    }));
  }

  async function save(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setBusy(true);
    setError("");
    let uploadedAsset;
    try {
      let image = form.image.trim();
      let imagePublicId = form.imagePublicId || "";
      const file = selectedFile;
      if (file) {
        const uploadForm = new FormData();
        uploadForm.append("image", file);
        const upload = await fetch("/api/admin/categories/upload", {
          method: "POST",
          body: uploadForm,
        });
        const uploaded = await upload.json();
        if (!upload.ok) throw Error(uploaded.message || "Image upload failed.");
        uploadedAsset = uploaded;
        image = uploaded.url;
        imagePublicId = uploaded.publicId;
      }

      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        image,
        imagePublicId,
        icon: form.icon.trim(),
        showIcon: form.showIcon,
      };
      const response = await fetch(
        editingId
          ? `/api/admin/categories/${editingId}`
          : "/api/admin/categories",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw Error(result.message || "Could not save collection.");
      if (result.cleanupWarnings?.length)
        setError("Collection saved. Old image cleanup is queued and will retry automatically.");

      setFormOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      setSelectedFile(null);
      formElement.reset();
      await load();
      await onSaved();
    } catch (saveError) {
      if (uploadedAsset)
        await fetch("/api/admin/upload", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(uploadedAsset),
        }).catch(() => {});
      setError(saveError.message || "Could not save collection.");
    } finally {
      setBusy(false);
    }
  }

  async function setVisibility(collection) {
    const id = collection.id || collection._id;
    const response = await fetch(`/api/admin/categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: collection.active === false }),
    });
    if (!response.ok) {
      setError("Could not update collection visibility.");
      return;
    }
    await load();
    await onSaved();
  }

  return (
    <section className="admin-panel collection-manager">
      <div className="panel-heading">
        <div>
          <h2>Shop collections</h2>
          <p>Choose the card image and whether to show its symbol.</p>
        </div>
        <button className="button olive" onClick={startNew}>
          ＋ Add collection
        </button>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="collection-list">
        {collections.map((collection) => {
          const id = collection.id || collection._id;
          return (
            <article
              className={`collection-row${collection.active === false ? " is-hidden" : ""}`}
              key={id}
            >
              {collection.image ? (
                <img src={collection.image} alt="" />
              ) : (
                <div className="collection-placeholder" aria-hidden="true">
                  {collection.showIcon !== false ? collection.icon || "✿" : ""}
                </div>
              )}
              <div className="collection-row-copy">
                <b>{collection.name}</b>
                <small>{collection.description || "No description yet"}</small>
                <small>
                  {collection.showIcon === false || !collection.icon
                    ? "Symbol hidden"
                    : `Symbol: ${collection.icon}`}
                  {collection.active === false ? " · Hidden from shop" : ""}
                </small>
              </div>
              <button type="button" onClick={() => startEdit(collection)}>
                Edit
              </button>
              <button type="button" onClick={() => setVisibility(collection)}>
                {collection.active === false ? "Show" : "Hide"}
              </button>
            </article>
          );
        })}
      </div>

      {formOpen && (
        <form className="collection-form" onSubmit={save}>
          <div className="collection-form-heading">
            <h3>
              {editingId ? "Edit collection card" : "New collection card"}
            </h3>
            <button
              type="button"
              aria-label="Close collection form"
              onClick={() => setFormOpen(false)}
            >
              ×
            </button>
          </div>
          <div className="collection-form-grid">
            <label>
              Card name
              <input
                name="name"
                value={form.name}
                onChange={updateField}
                maxLength={60}
                required
              />
            </label>
            <label>
              Short description
              <input
                name="description"
                value={form.description}
                onChange={updateField}
                maxLength={100}
                placeholder="A short line below the title"
              />
            </label>
            <label className="collection-image-field">
              Card image
              <input
                name="imageFile"
                type="file"
                accept="image/*"
                onChange={(event) =>
                  setSelectedFile(event.target.files?.[0] || null)
                }
              />
              <small>
                Choose an image file or paste an image URL below. Local uploads
                are saved on this computer; production uses Cloudinary.
              </small>
            </label>
            <label>
              Image URL
              <input
                name="image"
                value={form.image}
                onChange={updateField}
                placeholder="https://… or /products/image.jpeg"
              />
            </label>
          </div>
          <div className="collection-symbol-row">
            <label className="collection-symbol-toggle">
              <input
                type="checkbox"
                name="showIcon"
                checked={form.showIcon}
                onChange={updateField}
              />
              Show symbol on this card
            </label>
            <label className="collection-symbol-input">
              Symbol
              <input
                name="icon"
                value={form.icon}
                onChange={updateField}
                disabled={!form.showIcon}
                maxLength={8}
                placeholder="✿"
              />
            </label>
          </div>
          {(filePreview || form.image) && (
            <div className="collection-image-preview-wrap">
              <img
                className="collection-image-preview"
                src={filePreview || form.image}
                alt="Card preview"
              />
              <button
                type="button"
                className="collection-cancel"
                onClick={() => {
                  setForm((current) => ({
                    ...current,
                    image: "",
                    imagePublicId: "",
                  }));
                  setSelectedFile(null);
                }}
              >
                Remove image
              </button>
            </div>
          )}
          <div className="collection-form-actions">
            <button
              type="button"
              className="collection-cancel"
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </button>
            <button className="button olive" disabled={busy}>
              {busy ? "Saving…" : "Save collection"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default CollectionManager;
