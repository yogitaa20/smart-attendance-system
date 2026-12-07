import React from "react";
import { Link } from "react-router-dom";
import "../../styles/App.css";

function NotFound() {
  return (
    <div className="sa-center-screen">
      <div className="sa-panel" style={{ textAlign: "center" }}>
        <h1>404</h1>
        <p className="sa-muted">This page does not exist.</p>
        <Link to="/" className="sa-btn">Go to Home</Link>
      </div>
    </div>
  );
}

export default NotFound;
