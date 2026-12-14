import React, { useEffect, useState } from "react";

const defaultContact = {
  whatsappLink: "",
  contactEmail: "hello@saki.in",
  instagramHandle: "saki.bywomen",
};

function Contact() {
  const [contact, setContact] = useState(defaultContact);
  useEffect(() => {
    fetch("/api/contact-details")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => data && setContact({ ...defaultContact, ...data }))
      .catch(() => {});
  }, []);
  const instagramHandle = String(contact.instagramHandle || "").replace(/^@/, "");
  return (
    <main className="page story">
      <span className="eyebrow">WE’RE HERE FOR YOU</span>
      <h1>Say hello.</h1>
      <p>
        Questions about an order, a custom hamper or just want to say hi? We’d
        love to hear from you.
      </p>
      <div className="contact-actions">
        {contact.whatsappLink && (
          <a
            className="button olive"
            href={contact.whatsappLink}
            target="_blank"
            rel="noreferrer"
          >
            Chat on WhatsApp →
          </a>
        )}
        {contact.contactEmail && (
          <a className="button olive" href={`mailto:${contact.contactEmail}`}>
            {contact.contactEmail}
          </a>
        )}
      </div>
      {instagramHandle && (
        <p className="muted">
          Instagram ·{" "}
          <a
            href={`https://www.instagram.com/${encodeURIComponent(instagramHandle)}/`}
            target="_blank"
            rel="noreferrer"
          >
            @{instagramHandle}
          </a>
        </p>
      )}
    </main>
  );
}

export default Contact;
