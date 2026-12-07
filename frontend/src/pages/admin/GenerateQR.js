import React, { useCallback, useEffect, useRef, useState } from "react";
import { getLabQr, getLabs, getSessionQr, getSessions } from "../../services/labService";
import QRCodeBox from "../../components/QRCodeBox";
import { Alert, EmptyState, Loading, PageHeader } from "../../components/ui";
import { errMsg } from "../../utils/format";

// Admin tool: (1) printable fixed QR for a lab door, (2) live rotating QR of any running session.
function GenerateQR() {
  const [labs, setLabs] = useState(null);
  const [labId, setLabId] = useState("");
  const [labQr, setLabQr] = useState(null);

  const [sessions, setSessions] = useState([]);
  const [sessionId, setSessionId] = useState("");
  const [live, setLive] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [error, setError] = useState("");
  const timer = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const [l, s] = await Promise.all([getLabs(), getSessions({ status: "active" })]);
        setLabs(l);
        setSessions(s);
      } catch (err) {
        setError(errMsg(err));
        setLabs([]);
      }
    })();
  }, []);

  const makeLabQr = async (id) => {
    setLabId(id);
    setLabQr(null);
    if (!id) return;
    try {
      setLabQr(await getLabQr(id));
    } catch (err) {
      setError(errMsg(err));
    }
  };

  // keep the live QR fresh: fetch a new one just after the current one expires
  const refreshLive = useCallback(async (id) => {
    clearTimeout(timer.current);
    if (!id) return;
    try {
      const q = await getSessionQr(id);
      setLive(q);
      setSecondsLeft(q.expiresIn);
      setError("");
      timer.current = setTimeout(() => refreshLive(id), q.expiresIn * 1000 + 300);
    } catch (err) {
      setLive(null);
      setError(errMsg(err));
    }
  }, []);

  useEffect(() => {
    refreshLive(sessionId);
    return () => clearTimeout(timer.current);
  }, [sessionId, refreshLive]);

  useEffect(() => {
    if (!live) return undefined;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [live]);

  return (
    <>
      <PageHeader title="Generate QR" subtitle="Print a fixed QR for a lab door, or show the live QR of a running session." />
      <Alert onClose={() => setError("")}>{error}</Alert>

      <div className="sa-two-col">
        <div className="sa-panel">
          <h2>Lab door QR (fixed)</h2>
          <p className="sa-muted" style={{ marginBottom: 12 }}>
            Students scanning this mark attendance for whatever session is running in that lab. It never changes,
            so it is less secure than the live QR (a photo of it can be shared).
          </p>
          {!labs ? <Loading /> : (
            <label className="sa-field sa-no-print">Choose lab
              <select value={labId} onChange={(e) => makeLabQr(e.target.value)}>
                <option value="">— select —</option>
                {labs.map((l) => <option key={l.id} value={l.id}>{l.name} ({l.code})</option>)}
              </select>
            </label>
          )}
          {labQr && (
            <div style={{ marginTop: 16 }}>
              <QRCodeBox value={labQr.payload} caption={`${labQr.lab.name} (${labQr.lab.code})`} />
              <p className="sa-code" style={{ textAlign: "center" }}>{labQr.payload}</p>
              <div className="sa-actions sa-no-print" style={{ justifyContent: "center", marginTop: 8 }}>
                <button className="sa-btn sa-btn-sm" onClick={() => window.print()}>Print</button>
              </div>
            </div>
          )}
        </div>

        <div className="sa-panel sa-no-print">
          <h2>Live session QR (changes automatically)</h2>
          {sessions.length === 0 ? (
            <EmptyState>No session is running right now.</EmptyState>
          ) : (
            <label className="sa-field">Running sessions
              <select value={sessionId} onChange={(e) => { setLive(null); setSessionId(e.target.value); }}>
                <option value="">— select —</option>
                {sessions.map((s) => <option key={s.id} value={s.id}>{s.subject_code} · {s.lab_name} · {s.faculty_name}</option>)}
              </select>
            </label>
          )}
          {live && (
            <div style={{ marginTop: 16 }}>
              <QRCodeBox value={live.payload} caption={`Refreshes in ${secondsLeft}s`} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default GenerateQR;
