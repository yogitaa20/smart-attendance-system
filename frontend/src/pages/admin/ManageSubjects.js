import React, { useCallback, useEffect, useState } from "react";
import { faculty, subjects } from "../../services/adminService";
import { Alert, EmptyState, Loading, PageHeader } from "../../components/ui";
import { errMsg } from "../../utils/format";

const EMPTY = { code: "", name: "", department: "", semester: 1, faculty_id: "" };

function ManageSubjects() {
  const [list, setList] = useState(null);
  const [facultyList, setFacultyList] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, f] = await Promise.all([subjects.list(), faculty.list()]);
      setList(s);
      setFacultyList(f);
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
      setList([]);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const reset = () => { setForm(EMPTY); setEditingId(null); };

  const edit = (s) => {
    setEditingId(s.id);
    setForm({ code: s.code, name: s.name, department: s.department, semester: s.semester, faculty_id: s.faculty_id || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingId) await subjects.update(editingId, form);
      else await subjects.create(form);
      setMsg({ type: "success", text: editingId ? "Subject updated" : "Subject added" });
      reset();
      load();
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (s) => {
    if (!window.confirm(`Delete subject ${s.code}?`)) return;
    try {
      await subjects.remove(s.id);
      setMsg({ type: "success", text: "Subject deleted" });
      if (editingId === s.id) reset();
      load();
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    }
  };

  const sync = async (s) => {
    try {
      const updated = await subjects.syncEnrollment(s.id);
      setMsg({ type: "success", text: `${s.code}: ${updated.student_count} student(s) enrolled` });
      load();
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    }
  };

  return (
    <>
      <PageHeader title="Manage Subjects" subtitle="Every student of the same department and semester is enrolled automatically." />
      <Alert type={msg.type} onClose={() => setMsg({ type: "", text: "" })}>{msg.text}</Alert>

      <div className="sa-panel">
        <h2>{editingId ? "Edit subject" : "Add subject"}</h2>
        <form className="sa-form" onSubmit={submit}>
          <div className="sa-form-grid">
            <label>Subject code<input value={form.code} onChange={set("code")} required maxLength={20} /></label>
            <label>Subject name<input value={form.name} onChange={set("name")} required maxLength={120} /></label>
            <label>Department<input value={form.department} onChange={set("department")} required maxLength={80} /></label>
            <label>Semester
              <select value={form.semester} onChange={set("semester")}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <label>Faculty
              <select value={form.faculty_id} onChange={set("faculty_id")}>
                <option value="">— not assigned —</option>
                {facultyList.filter((f) => f.is_active || String(f.id) === String(form.faculty_id)).map((f) => (
                  <option key={f.id} value={f.id}>{f.name} ({f.employee_id})</option>
                ))}
              </select>
            </label>
          </div>
          <div className="sa-form-actions">
            <button className="sa-btn" disabled={busy}>{busy ? "Saving…" : editingId ? "Save changes" : "Add subject"}</button>
            {editingId && <button type="button" className="sa-btn sa-btn-ghost" onClick={reset}>Cancel</button>}
          </div>
        </form>
      </div>

      <div className="sa-panel">
        <h2>All subjects {list ? `(${list.length})` : ""}</h2>
        {!list ? <Loading /> : list.length === 0 ? <EmptyState>No subjects yet.</EmptyState> : (
          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead><tr><th>Code</th><th>Name</th><th>Dept</th><th>Sem</th><th>Faculty</th><th>Students</th><th>Sessions</th><th /></tr></thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id}>
                    <td>{s.code}</td><td>{s.name}</td><td>{s.department}</td><td>{s.semester}</td>
                    <td>{s.faculty_name || <span className="sa-muted">not assigned</span>}</td>
                    <td>{s.student_count}</td><td>{s.session_count}</td>
                    <td className="sa-row-actions">
                      <button className="sa-btn sa-btn-ghost sa-btn-sm" onClick={() => edit(s)}>Edit</button>
                      <button className="sa-btn sa-btn-ghost sa-btn-sm" onClick={() => sync(s)} title="Re-check which students belong to this subject">Sync</button>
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

export default ManageSubjects;
