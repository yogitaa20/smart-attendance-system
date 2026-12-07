import React, { useCallback, useEffect, useRef, useState } from "react";
import { endSession, getLabs, getSessionQr, getSessions, startSession } from "../../services/labService";
import { getMySubjects } from "../../services/adminService";
import { getRoster } from "../../services/attendanceService";
import QRCodeBox from "../../components/QRCodeBox";
import { Alert, EmptyState, Loading, PageHeader, StatusBadge } from "../../components/ui";
import { errMsg, fmtDateTime, fmtTime } from "../../utils/format";

function LabSessionControl() {
  const [subjects, setSubjects] = useState([]);
  const [labs, setLabs] = useState([]);
  const [subjectId, setSubjectId] = useState("");
  const [labId, setLabId] = useState("");
  const [session, setSession] = useState(null); // active session (or null)
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const [qr, setQr] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [roster, setRoster] = useState([]);
  const qrTimer = useRef(null);

  // initial load
  useEffect(() => {
    (async () => {
      try {
        const [s, l, active] = await Promise.all([getMySubjects(), getLabs(), getSessions({ status: "active" })]);
        setSubjects(s);
        setLabs(l);
        setSession(active[0] || null);
      } catch (err) {
        setMsg({ type: "error", text: errMsg(err) });
      } finally {
        setReady(true);
      }
    })();
  }, []);

  // rotating QR: ask for a new one right after the current one expires
  const refreshQr = useCallback(async (id) => {
    clearTimeout(qrTimer.current);
    try {
      const q = await getSessionQr(id);
      setQr(q);
      setSecondsLeft(q.expiresIn);
      qrTimer.current = setTimeout(() => refreshQr(id), q.expiresIn * 1000 + 300);
    } catch (err) {
      setQr(null);
      setMsg({ type: "error", text: errMsg(err) });
    }
  }, []);

  const sessionId = session?.id;
  useEffect(() => {
    if (!sessionId) return undefined;
    refreshQr(sessionId);
    return () => clearTimeout(qrTimer.current);
  }, [sessionId, refreshQr]);

  useEffect(() => {
    if (!qr) return undefined;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [qr]);

  // live attendee list (refresh every 5 seconds)
  useEffect(() => {
    if (!sessionId) return undefined;
    let stopped = false;
    const load = async () => {
      try {
        const r = await getRoster(sessionId);
        if (!stopped) setRoster(r.students);
      } catch { /* ignore a failed refresh, the next one will retry */ }
    };
    load();
    const t = setInterval(load, 5000);
    return () => { stopped = true; clearInterval(t); };
  }, [sessionId]);

  const start = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const s = await startSession(subjectId, labId);
      setSession(s);
      setMsg({ type: "success", text: "Session started. Show the QR code to your students." });
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      setBusy(false);
    }
  };

  const end = async () => {
    if (!window.confirm("End this session? Students will no longer be able to scan.")) return;
    setBusy(true);
    try {
      await endSession(session.id);
      clearTimeout(qrTimer.current);
      setSession(null);
      setQr(null);
      setRoster([]);
      setMsg({ type: "success", text: "Session ended. You can still correct attendance from “Mark Attendance”." });
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      setBusy(false);
    }
  };

  if (!ready) return <Loading />;

  const present = roster.filter((r) => r.status === "present" || r.status === "late").length;

  return (
    <>
      <PageHeader title="Lab Session" subtitle="Start a session, show the live QR code, and watch students check in." />
      <Alert type={msg.type} onClose={() => setMsg({ type: "", text: "" })}>{msg.text}</Alert>

      {!session ? (
        <div className="sa-panel sa-narrow">
          <h2>Start a new session</h2>
          {subjects.length === 0 ? (
            <EmptyState>No subjects are assigned to you yet. Ask the admin to assign one.</EmptyState>
          ) : (
            <form className="sa-form" onSubmit={start}>
              <label>Subject
                <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} required>
                  <option value="">— select subject —</option>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} – {s.name} ({s.student_count} students)</option>)}
                </select>
              </label>
              <label>Lab
                <select value={labId} onChange={(e) => setLabId(e.target.value)} required>
                  <option value="">— select lab —</option>
                  {labs.map((l) => <option key={l.id} value={l.id} disabled={l.active_sessions > 0}>{l.name} ({l.code}){l.active_sessions > 0 ? " – in use" : ""}</option>)}
                </select>
              </label>
              <button className="sa-btn sa-btn-success" disabled={busy}>{busy ? "Starting…" : "Start session"}</button>
            </form>
          )}
        </div>
      ) : (
        <div className="sa-two-col">
          <div className="sa-panel">
            <h2>{session.subject_code} – {session.subject_name}</h2>
            <p className="sa-muted" style={{ marginBottom: 16 }}>
              {session.lab_name} · started {fmtDateTime(session.start_time)} <StatusBadge status="active" />
            </p>
            {qr ? (
              <QRCodeBox value={qr.payload} size={280} caption={`Code changes in ${secondsLeft}s – students must scan the one on screen`} />
            ) : (
              <Loading text="Preparing QR…" />
            )}
            <div className="sa-actions" style={{ justifyContent: "center", marginTop: 16 }}>
              <button className="sa-btn sa-btn-danger" onClick={end} disabled={busy}>End session</button>
            </div>
          </div>

          <div className="sa-panel">
            <h2>Attendance ({present}/{roster.length})</h2>
            {roster.length === 0 ? <EmptyState>No students enrolled in this subject.</EmptyState> : (
              <div className="sa-table-wrap">
                <table className="sa-table">
                  <thead><tr><th>Roll no</th><th>Name</th><th>Status</th><th>Time</th></tr></thead>
                  <tbody>
                    {roster.map((r) => (
                      <tr key={r.student_id}>
                        <td>{r.roll_no}</td><td>{r.name}</td><td><StatusBadge status={r.status} /></td><td>{r.status ? fmtTime(r.marked_at) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default LabSessionControl;
