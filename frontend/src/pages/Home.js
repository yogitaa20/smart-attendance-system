import React from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/Home.css";

function Home() {
  const navigate = useNavigate();

  return (
    <div className="home">

      {/* NAVBAR */}
      <nav className="navbar">

        {/* Dummy Logo */}
        <div className="logo">
          <img
            src="https://dummyimage.com/120x60/4facfe/ffffff&text=QR+Lab"
            alt="logo"
          />
        </div>

        <ul className="nav-links">
          <li><Link to="/">Home</Link></li>

          {/* Smooth scroll instead of anchor */}
          <li>
            <span onClick={() => {
              document.getElementById("about").scrollIntoView({ behavior: "smooth" });
            }}>
              About
            </span>
          </li>

          <li><Link to="/login">Login</Link></li>
        </ul>
      </nav>

      {/* HERO SECTION */}
      <section className="hero">
        <div className="box">
          <h1>QR Based Lab Entry System</h1>
          <p>Secure, fast & digital attendance tracking for labs</p>

          <button
            className="btn"
            onClick={() => navigate("/login")}
          >
            Get Started
          </button>
        </div>
      </section>

      {/* ABOUT */}
      <section className="about" id="about">
        <h2>Revolutionizing Lab Access with QR Technology</h2>
        <p>Make your laboratory smarter, safer, and more efficient</p>

        <div className="cards">

          <div className="card">
            <h3>QR Entry</h3>
            <p>Scan QR to enter lab</p>
          </div>

          <div className="card">
            <h3>Auto Attendance</h3>
            <p>Digital record system</p>
          </div>

          <div className="card">
            <h3>Secure Access</h3>
            <p>Only valid users allowed</p>
          </div>

        </div>
      </section>

    </div>
  );
}

export default Home;