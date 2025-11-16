import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import cpsu from "../assets/cpsu.png";
import "./Login.css";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [loginRole, setLoginRole] = useState("");
  const navigate = useNavigate();

  const handleLogin = async () => {
    if (!email || !password) {
      alert("⚠️ Please fill in all fields.");
      return;
    }

    try {
      const res = await axios.post("http://localhost:5000/login", {
        email,
        password,
      });

      if (res.data.success) {

        // Store user data in localStorage
        if (res.data.user) {
          localStorage.setItem('currentUser', JSON.stringify(res.data.user));
          localStorage.setItem('isAuthenticated', 'true');
          
          // Store individual fields for easy access
          localStorage.setItem('studentName', `${res.data.user.first_name} ${res.data.user.last_name}`);
          localStorage.setItem('studentEmail', res.data.user.email);
          localStorage.setItem('studentId', res.data.user.student_id);
          localStorage.setItem('studentCourse', res.data.user.course);
          localStorage.setItem('studentYear', res.data.user.year);
          localStorage.setItem('studentPhone', res.data.user.phone);
          localStorage.setItem('studentCity', res.data.user.city);
          localStorage.setItem('studentSemester', res.data.user.semester);
        }

        // Redirect based on role
        const role = res.data.role === "admin" ? "admin" : "student";
        setLoginRole(role);
        setShowSuccess(true);
        setTimeout(() => {
          if (role === "admin") {
            navigate("/admin");
          } else {
            navigate("/student");
          }
        }, 800);
      } else {
        alert("❌ Invalid email or password.");
      }
    } catch (err) {
      console.error("Login error:", err);
      if (err.response?.status === 401) {
        alert("❌ Invalid email or password.");
      } else if (err.response?.status === 404) {
        alert("❌ User not found. Please check your email.");
      } else {
        alert("⚠️ Server error. Please try again later.");
      }
    }
  };

  return (
    <div className="container">
      <div className="Logo">
        <img src={cpsu} alt="cpsu logo" />
      </div>

      <div className="card">
        <h2 className="login">Log in</h2>

        <div className="inputBox">
          <input
            type="text"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <span className="user">Email</span>
        </div>

        <div className="inputBox">
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <span>Password</span>
        </div>

        <button className="enter" onClick={handleLogin}>
          Enter
        </button>

        <p className="switch-text">
          Don’t have an account?{" "}
          <Link to="/register" className="register-link">
            Register
          </Link>
        </p>
      </div>

      {showSuccess && (
        <div className="success-panel" role="status" aria-live="polite">
          <div className="success-badge">
            <span className="success-dot" />
            <span className="success-text">
              {loginRole === "admin" ? "Admin" : "Student"} login successful
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
