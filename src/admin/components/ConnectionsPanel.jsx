import React, { useEffect, useState } from "react";

const labels = {
  database: {
    connected: "MongoDB connected",
    "development-json": "Using local JSON storage",
  },
  cloudinary: {
    configured: "Cloudinary credentials set",
    "missing-credentials": "Cloudinary credentials missing",
  },
  environment: {
    production: "Production mode",
    development: "Development mode",
  },
};

function ConnectionsPanel() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");

  async function refresh() {
    setError("");
    try {
      const response = await fetch("/api/admin/status");
      if (!response.ok) throw Error("Could not load service status.");
      setStatus(await response.json());
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <section className="admin-panel connections-panel">
      <div className="panel-heading">
        <div>
          <h2>Store connections</h2>
          <p>Check the services used by your shop.</p>
        </div>
        <button onClick={refresh}>Refresh ↻</button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="connection-list">
        {Object.entries(labels).map(([key, states]) => {
          const value = status?.[key];
          return (
            <div className="connection-row" key={key}>
              <span>
                {key === "database"
                  ? "Product and order database"
                  : key === "cloudinary"
                    ? "Product image storage"
                    : "App environment"}
              </span>
              <b
                className={
                  value === "connected" ||
                  value === "configured" ||
                  value === "production"
                    ? "connection-good"
                    : "connection-attention"
                }
              >
                {value ? states[value] || value : "Checking…"}
              </b>
            </div>
          );
        })}
      </div>
      <p className="muted connection-note">
        Service credentials stay on the server and are never shown here.
      </p>
    </section>
  );
}

export default ConnectionsPanel;
