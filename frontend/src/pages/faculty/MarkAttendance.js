import React, { useEffect, useState } from "react";
import { getSessions } from "../../services/labService";
import { getRoster, markManual } from "../../services/attendanceService";
import { Alert, EmptyState, Loading, PageHeader } from "../../components/ui";
import { errMsg, fmtDateTime } from "../../utils/format";

const OPTIONS = ["present", "late", "absent"];

function MarkAttendance() {
  const [sessions, setSessions] = useState(null);
  const [sessionId, setSessionId] = useState("");
  const [students, setStudents] = useState(null);
  const [marks, setMarks] = useState({}); // student_id -> status
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getSessions({ limit: 50 })
      .then(setSessions)
      .catch((err) => { setMsg({ type: "error", text: errMsg(err) }); setSessions([]); });
  }, []);

  const loadRoster = async (id) => {
    setSessionId(id);
    setStudents(null);
    setMarks({});
    if (!id) return;
    try {
      const r = await getRoster(id);
      setStudents(r.students);
      setMarks(Object.fromEntries(r.students.filter((s) => s.status).map((s) => [s.student_id, s.status])));
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    }
  };

  const setAll = (status) => setMarks(Object.fromEntries(students.map((s) => [s.student_id, status])));

  const save = async () => {
    const records = Object.entries(marks).map(([student_id, status]) => ({ student_id: Number(student_id), status }));
    if (records.length === 0) return setMsg({ type: "error", text: "Choose a status for at least one student" });
    setBusy(true);
    try {
      const res = await markManual(sessionId, records);
      setMsg({ type: "success", text: res.message });
      await loadRoster(sessionId);
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Mark Attendance" subtitle="Add or correct attendance by hand for any of your sessions." />
      <Alert type={msg.type} onClose={() => setMsg({ type: "", text: "" })}>{msg.text}</Alert>

      <div className="sa-panel">
        {!sessions ? <Loading /> : sessions.length === 0 ? (
          <EmptyState>You have no sessions yet. Start one from “Lab Session”.</EmptyState>
        ) : (
          <label className="sa-field" style={{ maxWidth: 520 }}>Session
            <select value={sessionId} onChange={(e) => loadRoster(e.target.value)}>
              <option value="">— select a session —</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.subject_code} · {s.lab_name} · {fmtDateTime(s.start_time)} {s.status === "active" ? "(live)" : ""}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {sessionId && (
        <div className="sa-panel">
          {!students ? <Loading /> : students.length === 0 ? <EmptyState>No students in this session.</EmptyState> : (
            <>
              <div className="sa-actions" style={{ marginBottom: 12 }}>
                <button className="sa-btn sa-btn-ghost sa-btn-sm" onClick={() => setAll("present")}>Mark all present</button>
                <button className="sa-btn sa-btn-ghost sa-btn-sm" onClick={() => setAll("absent")}>Mark all absent</button>
                <button className="sa-btn sa-btn-sm" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save attendance"}</button>
              </div>
              <div className="sa-table-wrap">
                <table className="sa-table">
                  <thead><tr><th>Roll no</th><th>Name</th><th>Status</th><th>Method</th></tr></thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s.student_id}>
                        <td>{s.roll_no}</td><td>{s.name}</td>
                        <td>
                          <div className="sa-segmented">
                            {OPTIONS.map((o) => (
                              <button type="button" key={o} className={`${marks[s.student_id] === o ? "on" : ""} ${o}`}
                                onClick={() => setMarks({ ...marks, [s.student_id]: o })}>{o}</button>
                            ))}
                          </div>
                        </td>
                        <td className="sa-muted">{s.method || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="sa-muted" style={{ marginTop: 12 }}>Students without a selected status stay “not marked”.</p>
            </>
          )}
        </div>
      )}
    </>
  );
}

export default MarkAttendance;
