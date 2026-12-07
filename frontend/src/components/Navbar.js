import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="sa-topbar sa-no-print">
      <div className="sa-topbar-left">
        <button className="sa-menu-btn" onClick={onMenuClick} aria-label="Toggle menu">☰</button>
        <Link to="/" className="sa-brand">QR Lab Attendance</Link>
      </div>
      <div className="sa-topbar-right">
        <span className="sa-user">
          {user?.name} <span className={`sa-badge role-${user?.role}`}>{user?.role}</span>
        </span>
        <Link to="/change-password" className="sa-link">Change password</Link>
        <button className="sa-btn sa-btn-ghost sa-btn-sm" onClick={handleLogout}>Logout</button>
      </div>
    </header>
  );
}

export default Navbar;
