import React, { useState } from "react";

function PasswordForm() {
  const [notice, setNotice] = useState("");
  async function change(e) {
    e.preventDefault();
    let f = new FormData(e.currentTarget);
    let r = await fetch("/api/admin/password", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currentPassword: f.get("current"),
        newPassword: f.get("next"),
      }),
    });
    setNotice(r.ok ? "Password updated." : (await r.json()).message);
  }
  return (
    <div className="admin-panel password-panel">
      <h2>Change your password</h2>
      <p>Keep your studio access private.</p>
      <form onSubmit={change}>
        <label>
          Current password
          <input name="current" type="password" required />
        </label>
        <label>
          New password
          <input name="next" type="password" minLength="8" required />
        </label>
        {notice && <p>{notice}</p>}
        <button className="button olive">Update password →</button>
      </form>
    </div>
  );
}

export default PasswordForm;
