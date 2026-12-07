import React, { useEffect, useState } from "react";
import { getMyHistory, getMySummary } from "../../services/attendanceService";
import { Alert, EmptyState, Loading, PageHeader, StatusBadge } from "../../components/ui";
import { ATTENDANCE_THRESHOLD, errMsg, fmtDateTime, fmtPct, pctClass } from "../../utils/format";

function ViewAttendance() {
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState(null);
  const [subjectId, setSubjectId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getMySummary().then(setSummary).catch((err) => setError(errMsg(err)));
  }, []);

  useEffect(() => {
    setHistory(null);
    getMyHistory(subjectId || undefined).then(setHistory).catch((err) => { setError(errMsg(err)); setHistory([]); });
  }, [subjectId]);

  const low = summary?.subjects.filter((s) => s.percentage !== null && s.percentage < ATTENDANCE_THRESHOLD) || [];

  return (
    <>
      <PageHeader title="My Attendance" subtitle="Your attendance for every finished lab session" />
      <Alert onClose={() => setError("")}>{error}</Alert>
      {low.length > 0 && (
        <Alert type="warn">Below {ATTENDANCE_THRESHOLD}%: {low.map((s) => `${s.code} (${s.percentage}%)`).join(", ")}</Alert>
      )}

      <div className="sa-panel">
        <h2>Summary</h2>
        {!summary ? <Loading /> : summary.subjects.length === 0 ? <EmptyState>No subjects yet.</EmptyState> : (
          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead><tr><th>Subject</th><th>Attended</th><th>Total sessions</th><th>Percentage</th></tr></thead>
              <tbody>
                {summary.subjects.map((s) => (
                  <tr key={s.subject_id}>
                    <td>{s.code} – {s.name}</td><td>{s.attended}</td><td>{s.total_sessions}</td>
                    <td className={`sa-pct ${pctClass(s.percentage)}`}>{fmtPct(s.percentage)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="sa-panel">
        <div className="sa-page-header" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>History</h2>
          <select className="sa-search" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">All subjects</option>
            {summary?.subjects.map((s) => <option key={s.subject_id} value={s.subject_id}>{s.code}</option>)}
          </select>
        </div>
        {!history ? <Loading /> : history.length === 0 ? <EmptyState>No sessions recorded yet.</EmptyState> : (
          <div className="sa-table-wrap">
            <table className="sa-table">
              <thead><tr><th>Date</th><th>Subject</th><th>Lab</th><th>Status</th><th>How</th></tr></thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.session_id}>
                    <td>{fmtDateTime(h.start_time)}</td><td>{h.subject_code}</td><td>{h.lab_name}</td>
                    <td><StatusBadge status={h.status} /></td><td className="sa-muted">{h.method || "—"}</td>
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

export default ViewAttendance;
