import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getFacultyDashboard } from "../../services/adminService";
import { getSubjectReport } from "../../services/attendanceService";
import { Alert, EmptyState, Loading, PageHeader, StatCard, StatusBadge } from "../../components/ui";
import { errMsg, fmtDateTime, fmtPct, pctClass } from "../../utils/format";

function FacultyDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    getFacultyDashboard().then(setData).catch((err) => setError(errMsg(err)));
  }, []);

  const openReport = async (subjectId) => {
    if (report && report.subject.id === subjectId) return setReport(null);
    setReportLoading(true);
    try {
      setReport(await getSubjectReport(subjectId));
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setReportLoading(false);
    }
  };

  return (
    <>
      <PageHeader title={`Welcome${data ? `, ${data.profile.name}` : ""}`} subtitle="Your subjects and recent lab sessions">
        <Link className="sa-btn sa-btn-sm" to="/faculty/session">Lab session</Link>
      </PageHeader>
      <Alert onClose={() => setError("")}>{error}</Alert>
      {!data ? (
        !error && <Loading />
      ) : (
        <>
          {data.active_session && (
            <Alert type="success">
              Session in progress: <strong>{data.active_session.subject_code}</strong> in {data.active_session.lab_name} (
              {data.active_session.present_count}/{data.active_session.enrolled_count} present).{" "}
              <Link to="/faculty/session" className="sa-link">Open session control →</Link>
            </Alert>
          )}
          <div className="sa-grid">
            <StatCard label="My subjects" value={data.stats.subjects} />
            <StatCard label="Sessions held" value={data.stats.sessions} />
            <StatCard label="Live session" value={data.active_session ? "Yes" : "No"} tone={data.active_session ? "ok" : ""} />
          </div>

          <div className="sa-panel">
            <h2>My subjects</h2>
            {data.subjects.length === 0 ? (
              <EmptyState>No subjects are assigned to you yet. Ask the admin to assign one.</EmptyState>
            ) : (
              <div className="sa-table-wrap">
                <table className="sa-table">
                  <thead><tr><th>Code</th><th>Name</th><th>Dept / Sem</th><th>Students</th><th>Sessions</th><th /></tr></thead>
                  <tbody>
                    {data.subjects.map((s) => (
                      <tr key={s.id}>
                        <td>{s.code}</td><td>{s.name}</td><td>{s.department} / {s.semester}</td><td>{s.student_count}</td><td>{s.session_count}</td>
                        <td><button className="sa-btn sa-btn-ghost sa-btn-sm" onClick={() => openReport(s.id)}>
                          {report && report.subject.id === s.id ? "Hide report" : "Report"}
                        </button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {reportLoading && <Loading text="Loading report…" />}
          {report && (
            <div className="sa-panel">
              <h2>{report.subject.code} – attendance report</h2>
              <p className="sa-muted" style={{ marginBottom: 12 }}>Based on {report.total_sessions} completed session(s).</p>
              {report.students.length === 0 ? <EmptyState>No students enrolled.</EmptyState> : (
                <div className="sa-table-wrap">
                  <table className="sa-table">
                    <thead><tr><th>Roll no</th><th>Name</th><th>Attended</th><th>Percentage</th></tr></thead>
                    <tbody>
                      {report.students.map((s) => (
                        <tr key={s.student_id}>
                          <td>{s.roll_no}</td><td>{s.name}</td><td>{s.attended}/{report.total_sessions}</td>
                          <td className={`sa-pct ${pctClass(s.percentage)}`}>{fmtPct(s.percentage)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          <div className="sa-panel">
            <h2>Recent sessions</h2>
            {data.recent_sessions.length === 0 ? <EmptyState>No sessions yet.</EmptyState> : (
              <div className="sa-table-wrap">
                <table className="sa-table">
                  <thead><tr><th>Subject</th><th>Lab</th><th>Started</th><th>Present</th><th>Status</th></tr></thead>
                  <tbody>
                    {data.recent_sessions.map((s) => (
                      <tr key={s.id}>
                        <td>{s.subject_code}</td><td>{s.lab_name}</td><td>{fmtDateTime(s.start_time)}</td>
                        <td>{s.present_count}/{s.enrolled_count}</td><td><StatusBadge status={s.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}

export default FacultyDashboard;
