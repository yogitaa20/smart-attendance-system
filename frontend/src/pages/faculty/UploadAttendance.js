import React, { useEffect, useRef, useState } from "react";
import { getSessions } from "../../services/labService";
import { uploadCsv } from "../../services/attendanceService";
import { Alert, EmptyState, Loading, PageHeader } from "../../components/ui";
import { errMsg, fmtDateTime } from "../../utils/format";

function downloadSample() {
  const csv = "roll_no,status\nCS101,present\nCS102,absent\nCS103,late\n";
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "attendance-sample.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function UploadAttendance() {
  const [sessions, setSessions] = useState(null);
  const [sessionId, setSessionId] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [result, setResult] = useState(null);
  const fileInput = useRef(null);

  useEffect(() => {
    getSessions({ limit: 50 })
      .then(setSessions)
      .catch((err) => { setMsg({ type: "error", text: errMsg(err) }); setSessions([]); });
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!sessionId || !file) return setMsg({ type: "error", text: "Choose a session and a CSV file" });
    setBusy(true);
    setResult(null);
    try {
      const res = await uploadCsv(sessionId, file);
      setResult(res);
      setMsg({ type: res.errors.length ? "warn" : "success", text: res.message });
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Upload Attendance (CSV)" subtitle="Import attendance for a session from a spreadsheet saved as .csv">
        <button className="sa-btn sa-btn-ghost sa-btn-sm" onClick={downloadSample}>Download sample CSV</button>
      </PageHeader>
      <Alert type={msg.type} onClose={() => setMsg({ type: "", text: "" })}>{msg.text}</Alert>

      <div className="sa-panel sa-narrow" style={{ maxWidth: 560 }}>
        {!sessions ? <Loading /> : sessions.length === 0 ? (
          <EmptyState>You have no sessions yet. Start one from “Lab Session” first.</EmptyState>
        ) : (
          <form className="sa-form" onSubmit={submit}>
            <label>Session
              <select value={sessionId} onChange={(e) => setSessionId(e.target.value)} required>
                <option value="">— select a session —</option>
                {sessions.map((s) => <option key={s.id} value={s.id}>{s.subject_code} · {s.lab_name} · {fmtDateTime(s.start_time)}</option>)}
              </select>
            </label>
            <label>CSV file (max 1 MB)
              <input ref={fileInput} type="file" accept=".csv,text/csv" onChange={(e) => setFile(e.target.files[0] || null)} required />
            </label>
            <p className="sa-muted">
              Columns: <code>roll_no</code> (required) and <code>status</code> (<code>present</code>, <code>late</code> or <code>absent</code>;
              blank means present). Only students of the session’s subject are accepted.
            </p>
            <button className="sa-btn" disabled={busy}>{busy ? "Uploading…" : "Upload"}</button>
          </form>
        )}
      </div>

      {result && result.errors.length > 0 && (
        <div className="sa-panel">
          <h2>Rows that were skipped ({result.errors.length})</h2>
          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead><tr><th>Line</th><th>Roll no</th><th>Reason</th></tr></thead>
              <tbody>
                {result.errors.map((er, i) => <tr key={i}><td>{er.line}</td><td>{er.roll_no || "—"}</td><td>{er.reason}</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

export default UploadAttendance;
