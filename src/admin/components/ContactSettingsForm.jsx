import React, { useEffect, useState } from "react";

const defaults = {
  whatsappNumber: "",
  contactEmail: "hello@saki.in",
  instagramHandle: "saki.bywomen",
};

function ContactSettingsForm() {
  const [values, setValues] = useState(defaults);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/contact-details")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw Error(data.message || "Could not load settings.");
        setValues({ ...defaults, ...data });
      })
      .catch((error) => setNotice(error.message));
  }, []);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/contact-details", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.message || "Could not save contact details.");
      setValues({ ...defaults, ...data });
      setNotice("Contact details saved.");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-panel contact-settings-panel">
      <h2>Contact details</h2>
      <p>These details appear on the Contact page. The WhatsApp number stays private.</p>
      <form onSubmit={save}>
        <label>
          WhatsApp number with country code
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="Example: +91 98765 43210"
            value={values.whatsappNumber}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                whatsappNumber: event.target.value,
              }))
            }
          />
        </label>
        <label>
          Contact Gmail
          <input
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={values.contactEmail}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                contactEmail: event.target.value,
              }))
            }
          />
        </label>
        <label>
          Instagram handle
          <input
            type="text"
            autoComplete="off"
            placeholder="saki.bywomen"
            value={values.instagramHandle}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                instagramHandle: event.target.value,
              }))
            }
          />
        </label>
        {notice && <p className="contact-settings-notice" role="status">{notice}</p>}
        <button className="button olive" disabled={busy}>
          {busy ? "Saving…" : "Save contact details"}
        </button>
      </form>
    </section>
  );
}

export default ContactSettingsForm;
