import React from "react";

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="sa-page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="sa-muted">{subtitle}</p>}
      </div>
      {children && <div className="sa-actions">{children}</div>}
    </div>
  );
}

export function Alert({ type = "error", children, onClose }) {
  if (!children) return null;
  return (
    <div className={`sa-alert ${type}`} role={type === "error" ? "alert" : "status"}>
      <span>{children}</span>
      {onClose && (
        <button className="sa-alert-close" onClick={onClose} aria-label="Dismiss">×</button>
      )}
    </div>
  );
}

export const Loading = ({ text = "Loading…" }) => <p className="sa-muted sa-loading">{text}</p>;

export const EmptyState = ({ children }) => <p className="sa-empty">{children}</p>;

export function StatCard({ label, value, hint, tone }) {
  return (
    <div className={`sa-stat ${tone || ""}`}>
      <div className="sa-stat-value">{value}</div>
      <div className="sa-stat-label">{label}</div>
      {hint && <div className="sa-stat-hint">{hint}</div>}
    </div>
  );
}

export const StatusBadge = ({ status }) => (
  <span className={`sa-badge status-${status || "none"}`}>{status || "not marked"}</span>
);
