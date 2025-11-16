import React from "react";
import { useNavigate } from "react-router-dom";
import "./Landingpage.css";
import cpsu from "../assets/cpsu.png";


export default function Landingpage() {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    navigate("/login");
  };

  return (
    <div className="Landingpage">
      <header className="Landingpage_header">
        <img 
          src={cpsu}
          alt="cpsu logo" 
        />
        <h1 className="cpsu-title">CPSU</h1>

        <p>
          Student <br/>
          Management<br/>
          System
        </p>

        <div className="button-borders">
          <button className="primary-button" onClick={handleGetStarted}>
            GET STARTED
          </button>
        </div>
      </header>
    </div>
  );
}