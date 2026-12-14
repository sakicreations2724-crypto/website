import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function AdminLogin() {
  const nav = useNavigate(),
    [error, setError] = useState("");
  async function login(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      const r = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: f.get("email"),
          password: f.get("password"),
        }),
      });
      if (r.ok) nav("/admin");
      else setError("That email and password didn’t match.");
    } catch {
      setError("Start the SAKI server to sign in.");
    }
  }
  return (
    <main className="admin-login">
      <Link to="/" className="back-link">
        ← Back to home
      </Link>
      <div className="login-card">
        <img src="/logo.jpeg" />
        <span className="eyebrow">THE SAKI STUDIO</span>
        <h1>Welcome back.</h1>
        <p>Sign in to manage your little shop.</p>
        <form onSubmit={login}>
          <label>
            Email
            <input name="email" type="email" required autoComplete="username" />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
            />
          </label>
          {error && <div className="error">{error}</div>}
          <button className="button olive wide">Sign in →</button>
        </form>
      </div>
    </main>
  );
}

export default AdminLogin;
