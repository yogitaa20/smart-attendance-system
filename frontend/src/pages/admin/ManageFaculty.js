import React, { useCallback, useEffect, useState } from "react";
import { faculty } from "../../services/adminService";
import { Alert, EmptyState, Loading, PageHeader } from "../../components/ui";
import { errMsg } from "../../utils/format";

const EMPTY = { name: "", email: "", password: "", employee_id: "", department: "", is_active: true };

function ManageFaculty() {
  const [list, setList] = useState(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (q = "") => {
    try {
      setList(await faculty.list(q));
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
      setList([]);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search, load]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const reset = () => { setForm(EMPTY); setEditingId(null); };

  const edit = (f) => {
    setEditingId(f.id);
    setForm({ name: f.name, email: f.email, password: "", employee_id: f.employee_id, department: f.department, is_active: !!f.is_active });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingId) await faculty.update(editingId, form);
      else await faculty.create(form);
      setMsg({ type: "success", text: editingId ? "Faculty updated" : "Faculty added" });
      reset();
      load(search.trim());
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (f) => {
    if (!window.confirm(`Delete ${f.name}? (Faculty who already ran lab sessions cannot be deleted - disable them instead.)`)) return;
    try {
      await faculty.remove(f.id);
      setMsg({ type: "success", text: "Faculty deleted" });
      if (editingId === f.id) reset();
      load(search.trim());
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    }
  };

  return (
    <>
      <PageHeader title="Manage Faculty" subtitle="Create faculty accounts, then assign them to subjects." />
      <Alert type={msg.type} onClose={() => setMsg({ type: "", text: "" })}>{msg.text}</Alert>

      <div className="sa-panel">
        <h2>{editingId ? "Edit faculty" : "Add faculty"}</h2>
        <form className="sa-form" onSubmit={submit}>
          <div className="sa-form-grid">
            <label>Full name<input value={form.name} onChange={set("name")} required maxLength={100} /></label>
            <label>Email<input type="email" value={form.email} onChange={set("email")} required /></label>
            <label>{editingId ? "New password (leave blank to keep)" : "Password"}
              <input type="password" value={form.password} onChange={set("password")} required={!editingId} autoComplete="new-password" placeholder="Min 8 chars, letter + number" />
            </label>
            <label>Employee ID<input value={form.employee_id} onChange={set("employee_id")} required maxLength={30} /></label>
            <label>Department<input value={form.department} onChange={set("department")} required maxLength={80} /></label>
          </div>
          {editingId && (
            <label className="sa-check"><input type="checkbox" checked={form.is_active} onChange={set("is_active")} /> Account active (untick to block login)</label>
          )}
          <div className="sa-form-actions">
            <button className="sa-btn" disabled={busy}>{busy ? "Saving…" : editingId ? "Save changes" : "Add faculty"}</button>
            {editingId && <button type="button" className="sa-btn sa-btn-ghost" onClick={reset}>Cancel</button>}
          </div>
        </form>
      </div>

      <div className="sa-panel">
        <div className="sa-page-header" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>All faculty {list ? `(${list.length})` : ""}</h2>
          <input className="sa-search" placeholder="Search name, email, ID…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {!list ? <Loading /> : list.length === 0 ? <EmptyState>No faculty found.</EmptyState> : (
          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead><tr><th>Employee ID</th><th>Name</th><th>Email</th><th>Department</th><th>Subjects</th><th>Status</th><th /></tr></thead>
              <tbody>
                {list.map((f) => (
                  <tr key={f.id}>
                    <td>{f.employee_id}</td><td>{f.name}</td><td>{f.email}</td><td>{f.department}</td><td>{f.subject_count}</td>
                    <td><span className={`sa-badge ${f.is_active ? "on" : "off"}`}>{f.is_active ? "active" : "disabled"}</span></td>
                    <td className="sa-row-actions">
                      <button className="sa-btn sa-btn-ghost sa-btn-sm" onClick={() => edit(f)}>Edit</button>
                      <button className="sa-btn sa-btn-danger sa-btn-sm" onClick={() => remove(f)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export default ManageFaculty;
