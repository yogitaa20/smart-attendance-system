import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import "../styles/App.css";

// Page frame used by every logged-in page: top bar + side menu + page content.
function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="sa-app">
      <Navbar onMenuClick={() => setMenuOpen((o) => !o)} />
      <div className="sa-body">
        <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
        <main className="sa-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
