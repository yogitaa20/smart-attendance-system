import React, { useCallback, useEffect, useState } from "react";
import { students } from "../../services/adminService";
import { Alert, EmptyState, Loading, PageHeader } from "../../components/ui";
import { errMsg } from "../../utils/format";

const EMPTY = { name: "", email: "", password: "", roll_no: "", department: "", semester: 1, is_active: true };

function ManageStudents() {
  const [list, setList] = useState(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (q = "") => {
    try {
      setList(await students.list(q));
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
      setList([]);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(search.trim()), 250); // small delay while typing
    return () => clearTimeout(t);
  }, [search, load]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const reset = () => { setForm(EMPTY); setEditingId(null); };

  const edit = (s) => {
    setEditingId(s.id);
    setForm({ name: s.name, email: s.email, password: "", roll_no: s.roll_no, department: s.department, semester: s.semester, is_active: !!s.is_active });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingId) await students.update(editingId, form);
      else await students.create(form);
      setMsg({ type: "success", text: editingId ? "Student updated" : "Student added" });
      reset();
      load(search.trim());
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (s) => {
    if (!window.confirm(`Delete ${s.name}? Their attendance records will be deleted too. This cannot be undone.`)) return;
    try {
      await students.remove(s.id);
      setMsg({ type: "success", text: "Student deleted" });
      if (editingId === s.id) reset();
      load(search.trim());
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    }
  };

  return (
    <>
      <PageHeader title="Manage Students" subtitle="Students are enrolled automatically in subjects of the same department and semester." />
      <Alert type={msg.type} onClose={() => setMsg({ type: "", text: "" })}>{msg.text}</Alert>

      <div className="sa-panel">
        <h2>{editingId ? "Edit student" : "Add student"}</h2>
        <form className="sa-form" onSubmit={submit}>
          <div className="sa-form-grid">
            <label>Full name<input value={form.name} onChange={set("name")} required maxLength={100} /></label>
            <label>Email<input type="email" value={form.email} onChange={set("email")} required /></label>
            <label>{editingId ? "New password (leave blank to keep)" : "Password"}
              <input type="password" value={form.password} onChange={set("password")} required={!editingId} autoComplete="new-password" placeholder="Min 8 chars, letter + number" />
            </label>
            <label>Roll number<input value={form.roll_no} onChange={set("roll_no")} required maxLength={30} /></label>
            <label>Department<input value={form.department} onChange={set("department")} required maxLength={80} /></label>
            <label>Semester
              <select value={form.semester} onChange={set("semester")}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          </div>
          {editingId && (
            <label className="sa-check"><input type="checkbox" checked={form.is_active} onChange={set("is_active")} /> Account active (untick to block login)</label>
          )}
          <div className="sa-form-actions">
            <button className="sa-btn" disabled={busy}>{busy ? "Saving…" : editingId ? "Save changes" : "Add student"}</button>
            {editingId && <button type="button" className="sa-btn sa-btn-ghost" onClick={reset}>Cancel</button>}
          </div>
        </form>
      </div>

      <div className="sa-panel">
        <div className="sa-page-header" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>All students {list ? `(${list.length})` : ""}</h2>
          <input className="sa-search" placeholder="Search name, email, roll no…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {!list ? <Loading /> : list.length === 0 ? <EmptyState>No students found.</EmptyState> : (
          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead><tr><th>Roll no</th><th>Name</th><th>Email</th><th>Department</th><th>Sem</th><th>Status</th><th /></tr></thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id}>
                    <td>{s.roll_no}</td><td>{s.name}</td><td>{s.email}</td><td>{s.department}</td><td>{s.semester}</td>
                    <td><span className={`sa-badge ${s.is_active ? "on" : "off"}`}>{s.is_active ? "active" : "disabled"}</span></td>
                    <td className="sa-row-actions">
                      <button className="sa-btn sa-btn-ghost sa-btn-sm" onClick={() => edit(s)}>Edit</button>
                      <button className="sa-btn sa-btn-danger sa-btn-sm" onClick={() => remove(s)}>Delete</button>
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

export default ManageStudents;
