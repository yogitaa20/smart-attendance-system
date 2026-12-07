import React, { useCallback, useEffect, useState } from "react";
import { createLab, deleteLab, getLabs, updateLab } from "../../services/labService";
import { Alert, EmptyState, Loading, PageHeader } from "../../components/ui";
import { errMsg } from "../../utils/format";

const EMPTY = { name: "", code: "", location: "", capacity: 30, is_active: true };

function ManageLabs() {
  const [list, setList] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setList(await getLabs());
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
      setList([]);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const reset = () => { setForm(EMPTY); setEditingId(null); };

  const edit = (l) => {
    setEditingId(l.id);
    setForm({ name: l.name, code: l.code, location: l.location || "", capacity: l.capacity, is_active: !!l.is_active });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingId) await updateLab(editingId, form);
      else await createLab(form);
      setMsg({ type: "success", text: editingId ? "Lab updated" : "Lab added" });
      reset();
      load();
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (l) => {
    if (!window.confirm(`Delete lab ${l.name}? (Labs that already hosted sessions cannot be deleted - mark them inactive instead.)`)) return;
    try {
      await deleteLab(l.id);
      setMsg({ type: "success", text: "Lab deleted" });
      if (editingId === l.id) reset();
      load();
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    }
  };

  return (
    <>
      <PageHeader title="Manage Labs" subtitle="Labs are the rooms where faculty start attendance sessions." />
      <Alert type={msg.type} onClose={() => setMsg({ type: "", text: "" })}>{msg.text}</Alert>

      <div className="sa-panel">
        <h2>{editingId ? "Edit lab" : "Add lab"}</h2>
        <form className="sa-form" onSubmit={submit}>
          <div className="sa-form-grid">
            <label>Lab name<input value={form.name} onChange={set("name")} required maxLength={100} /></label>
            <label>Lab code (letters, numbers, - _)<input value={form.code} onChange={set("code")} required maxLength={30} pattern="[A-Za-z0-9_\-]+" title="Letters, numbers, - and _ only" /></label>
            <label>Location<input value={form.location} onChange={set("location")} maxLength={150} /></label>
            <label>Capacity<input type="number" min="1" max="1000" value={form.capacity} onChange={set("capacity")} required /></label>
          </div>
          <label className="sa-check"><input type="checkbox" checked={form.is_active} onChange={set("is_active")} /> Lab is in use (inactive labs cannot start sessions)</label>
          <div className="sa-form-actions">
            <button className="sa-btn" disabled={busy}>{busy ? "Saving…" : editingId ? "Save changes" : "Add lab"}</button>
            {editingId && <button type="button" className="sa-btn sa-btn-ghost" onClick={reset}>Cancel</button>}
          </div>
        </form>
      </div>

      <div className="sa-panel">
        <h2>All labs {list ? `(${list.length})` : ""}</h2>
        {!list ? <Loading /> : list.length === 0 ? <EmptyState>No labs yet.</EmptyState> : (
          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead><tr><th>Name</th><th>Code</th><th>Location</th><th>Capacity</th><th>Status</th><th>Live session</th><th /></tr></thead>
              <tbody>
                {list.map((l) => (
                  <tr key={l.id}>
                    <td>{l.name}</td><td>{l.code}</td><td>{l.location || "—"}</td><td>{l.capacity}</td>
                    <td><span className={`sa-badge ${l.is_active ? "on" : "off"}`}>{l.is_active ? "active" : "inactive"}</span></td>
                    <td>{l.active_sessions ? <span className="sa-badge status-active">in progress</span> : "—"}</td>
                    <td className="sa-row-actions">
                      <button className="sa-btn sa-btn-ghost sa-btn-sm" onClick={() => edit(l)}>Edit</button>
                      <button className="sa-btn sa-btn-danger sa-btn-sm" onClick={() => remove(l)}>Delete</button>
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

export default ManageLabs;
