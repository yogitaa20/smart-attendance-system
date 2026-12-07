import React from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const LINKS = {
  admin: [
    ["/admin", "Dashboard", true],
    ["/admin/students", "Students"],
    ["/admin/faculty", "Faculty"],
    ["/admin/subjects", "Subjects"],
    ["/admin/labs", "Labs"],
    ["/admin/qr", "Generate QR"],
  ],
  faculty: [
    ["/faculty", "Dashboard", true],
    ["/faculty/session", "Lab Session"],
    ["/faculty/mark", "Mark Attendance"],
    ["/faculty/upload", "Upload CSV"],
  ],
  student: [
    ["/student", "Dashboard", true],
    ["/student/scan", "Scan QR"],
    ["/student/attendance", "My Attendance"],
  ],
};

function Sidebar({ open, onNavigate }) {
  const { user } = useAuth();
  const links = LINKS[user?.role] || [];
  return (
    <aside className={`sa-sidebar sa-no-print ${open ? "open" : ""}`}>
      <nav>
        {links.map(([to, label, end]) => (
          <NavLink key={to} to={to} end={!!end} onClick={onNavigate} className={({ isActive }) => (isActive ? "active" : "")}>
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

export default Sidebar;
