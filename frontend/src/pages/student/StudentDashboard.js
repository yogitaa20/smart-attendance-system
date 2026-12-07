import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyActiveSessions, getMySummary } from "../../services/attendanceService";
import { Alert, EmptyState, Loading, PageHeader, StatCard } from "../../components/ui";
import { ATTENDANCE_THRESHOLD, errMsg, fmtPct, pctClass } from "../../utils/format";

function StudentDashboard() {
  const [summary, setSummary] = useState(null);
  const [active, setActive] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [s, a] = await Promise.all([getMySummary(), getMyActiveSessions()]);
        setSummary(s);
        setActive(a);
      } catch (err) {
        setError(errMsg(err));
      }
    })();
  }, []);

  return (
    <>
      <PageHeader title={`Hello${summary ? `, ${summary.student.name}` : ""}`}
        subtitle={summary ? `${summary.student.roll_no} · ${summary.student.department} · Semester ${summary.student.semester}` : ""}>
        <Link className="sa-btn sa-btn-sm" to="/student/scan">Scan QR</Link>
      </PageHeader>
      <Alert onClose={() => setError("")}>{error}</Alert>

      {!summary ? (
        !error && <Loading />
      ) : (
        <>
          {active.length > 0 && (
            <div className="sa-panel">
              <h2>Sessions running now</h2>
              {active.map((s) => (
                <div key={s.id} className="sa-actions" style={{ justifyContent: "space-between", padding: "8px 0" }}>
                  <span>
                    <strong>{s.subject_code}</strong> – {s.subject_name} · {s.lab_name} · {s.faculty_name}
                  </span>
                  {s.my_status && s.my_status !== "absent"
                    ? <span className={`sa-badge status-${s.my_status}`}>{s.my_status} ✓</span>
                    : <Link to="/student/scan" className="sa-btn sa-btn-success sa-btn-sm">Mark attendance</Link>}
                </div>
              ))}
            </div>
          )}

          <div className="sa-grid">
            <StatCard label="Overall attendance" value={fmtPct(summary.overall.percentage)}
              tone={pctClass(summary.overall.percentage)}
              hint={`${summary.overall.attended} of ${summary.overall.total_sessions} sessions`} />
            <StatCard label="Subjects" value={summary.subjects.length} />
          </div>

          {summary.overall.percentage !== null && summary.overall.percentage < ATTENDANCE_THRESHOLD && (
            <Alert type="warn">Your overall attendance is below {ATTENDANCE_THRESHOLD}%.</Alert>
          )}

          <div className="sa-panel">
            <h2>Subject-wise attendance</h2>
            {summary.subjects.length === 0 ? (
              <EmptyState>You are not enrolled in any subject yet. Ask the admin to check your department and semester.</EmptyState>
            ) : (
              <div className="sa-grid" style={{ marginBottom: 0 }}>
                {summary.subjects.map((s) => (
                  <div key={s.subject_id} className="sa-stat">
                    <div style={{ fontWeight: 600 }}>{s.code}</div>
                    <div className="sa-muted">{s.name}</div>
                    <div className={`sa-stat-value sa-pct ${pctClass(s.percentage)}`} style={{ marginTop: 8 }}>{fmtPct(s.percentage)}</div>
                    <div className={`sa-bar ${pctClass(s.percentage)}`}><div style={{ width: `${s.percentage || 0}%` }} /></div>
                    <div className="sa-stat-hint">{s.attended} of {s.total_sessions} sessions</div>
                  </div>
                ))}
              </div>
            )}
            <p className="sa-muted" style={{ marginTop: 12 }}>Percentages count sessions that have finished.</p>
          </div>
        </>
      )}
    </>
  );
}

export default StudentDashboard;
