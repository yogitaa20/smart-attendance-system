import React, { useState } from "react";
import { changePassword } from "../../services/authService";
import { Alert, PageHeader } from "../../components/ui";
import { errMsg } from "../../utils/format";

function ChangePassword() {
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.next !== form.confirm) return setMsg({ type: "error", text: "New passwords do not match" });
    setBusy(true);
    try {
      const res = await changePassword(form.current, form.next);
      setMsg({ type: "success", text: res.message });
      setForm({ current: "", next: "", confirm: "" });
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      setBusy(false);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <PageHeader title="Change password" subtitle="Use at least 8 characters with a letter and a number." />
      <div className="sa-panel sa-narrow">
        <Alert type={msg.type} onClose={() => setMsg({ type: "", text: "" })}>{msg.text}</Alert>
        <form onSubmit={submit} className="sa-form">
          <label>Current password<input type="password" value={form.current} onChange={set("current")} required autoComplete="current-password" /></label>
          <label>New password<input type="password" value={form.next} onChange={set("next")} required autoComplete="new-password" /></label>
          <label>Confirm new password<input type="password" value={form.confirm} onChange={set("confirm")} required autoComplete="new-password" /></label>
          <button className="sa-btn" disabled={busy}>{busy ? "Saving…" : "Change password"}</button>
        </form>
      </div>
    </>
  );
}

export default ChangePassword;
