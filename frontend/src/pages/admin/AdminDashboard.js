import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminStats } from "../../services/adminService";
import { Alert, EmptyState, Loading, PageHeader, StatCard, StatusBadge } from "../../components/ui";
import { errMsg, fmtDateTime } from "../../utils/format";

function SessionTable({ sessions }) {
  if (!sessions.length) return <EmptyState>No sessions yet.</EmptyState>;
  return (
    <div className="sa-table-wrap">
      <table className="sa-table">
        <thead><tr><th>Subject</th><th>Lab</th><th>Faculty</th><th>Started</th><th>Present</th><th>Status</th></tr></thead>
        <tbody>
          {sessions.map((s) => (
            <tr key={s.id}>
              <td>{s.subject_code} – {s.subject_name}</td>
              <td>{s.lab_name}</td>
              <td>{s.faculty_name}</td>
              <td>{fmtDateTime(s.start_time)}</td>
              <td>{s.present_count}/{s.enrolled_count}</td>
              <td><StatusBadge status={s.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setData(await getAdminStats());
      setError("");
    } catch (err) {
      setError(errMsg(err));
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000); // keep the live numbers fresh
    return () => clearInterval(t);
  }, [load]);

  return (
    <>
      <PageHeader title="Admin Dashboard" subtitle="Overview of the whole system">
        <Link className="sa-btn sa-btn-ghost sa-btn-sm" to="/admin/qr">Generate QR</Link>
      </PageHeader>
      <Alert>{error}</Alert>
      {!data ? (
        !error && <Loading />
      ) : (
        <>
          <div className="sa-grid">
            <StatCard label="Students" value={data.stats.students} />
            <StatCard label="Faculty" value={data.stats.faculty} />
            <StatCard label="Subjects" value={data.stats.subjects} />
            <StatCard label="Labs" value={data.stats.labs} />
            <StatCard label="Live sessions" value={data.stats.active_sessions} tone={data.stats.active_sessions ? "ok" : ""} />
            <StatCard label="Attendance marked today" value={data.stats.attendance_today} />
          </div>
          <div className="sa-panel">
            <h2>Live sessions</h2>
            <SessionTable sessions={data.active_sessions} />
          </div>
          <div className="sa-panel">
            <h2>Recent sessions</h2>
            <SessionTable sessions={data.recent_sessions} />
          </div>
        </>
      )}
    </>
  );
}

export default AdminDashboard;
