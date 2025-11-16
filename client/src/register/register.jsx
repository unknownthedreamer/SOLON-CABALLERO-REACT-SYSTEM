import { useState } from "react";
import { Link } from "react-router-dom";
import "./register.css";
import cpsuLogo from '../assets/cpsu.png';
import axios from "axios";
import { useNavigate } from "react-router-dom";



const Register = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    first_name: "",
    middle_name: "",
    last_name: "",
    email: "",
    student_id: "",
    phone: "",
    course: "",
    semester: "",
    year: "",
    city: "",
    password: "",
    confirm_password: "",
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const steps = [
    { number: 1, title: "Personal Information" },
    { number: 2, title: "Contact Information" },
    { number: 3, title: "Academic Information" },
    { number: 4, title: "Security" },
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validateStep = (step) => {
    const newErrors = {};
    switch (step) {
      case 1:
        if (!formData.first_name.trim()) newErrors.first_name = "First name is required";
        if (!formData.last_name.trim()) newErrors.last_name = "Last name is required";
        break;
      case 2:
        if (!formData.email) newErrors.email = "Email is required";
        else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = "Email is invalid";
        if (!formData.student_id.trim()) newErrors.student_id = "Student ID is required";
        if (!formData.phone.trim()) newErrors.phone = "Phone number is required";
        else if (!/^[0-9+\-\s()]+$/.test(formData.phone)) newErrors.phone = "Phone number is invalid";
        break;
      case 3:
        if (!formData.course) newErrors.course = "Course is required";
        if (!formData.semester) newErrors.semester = "Semester is required";
        if (!formData.year) newErrors.year = "Year level is required";
        if (!formData.city.trim()) newErrors.city = "City is required";
        break;
      case 4:
        if (!formData.password) newErrors.password = "Password is required";
        else if (formData.password.length < 6) newErrors.password = "Password must be at least 6 characters";
        if (!formData.confirm_password) newErrors.confirm_password = "Confirm password is required";
        else if (formData.password !== formData.confirm_password) newErrors.confirm_password = "Passwords do not match";
        break;
      default:
        break;
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) setCurrentStep((s) => Math.min(s + 1, 4));
  };
  const prevStep = () => setCurrentStep((s) => Math.max(s - 1, 1));

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
  
    if (!validateStep(4)) return;
  
    setIsLoading(true);
    setErrors({});
  
    try {
      const response = await axios.post("http://localhost:5000/register", formData, {
        headers: { "Content-Type": "application/json" },
      });
  
      console.log("✅ Backend response:", response.data);
  
      // ✅ Stop loading before showing alert
      setIsLoading(false);
  
      // ✅ Check if registration is successful
      if (response.data && (response.data.success || response.data.message)) {
        alert(response.data.message || "🎉 Registration successful!");
        
        // ✅ Reset form
        setFormData({
          first_name: "",
          middle_name: "",
          last_name: "",
          email: "",
          student_id: "",
          phone: "",
          course: "",
          semester: "",
          year: "",
          city: "",
          password: "",
          confirm_password: "",
        });
  
        setCurrentStep(1);
  
        // ✅ Redirect after short delay
        setTimeout(() => {
          navigate("/login");
        }, 1500);
      } else {
        alert("Registration completed but no confirmation from server. Please check backend response.");
      }
    } catch (err) {
      console.error("💥 Registration error:", err);
  
      // ✅ Always stop loading even on error
      setIsLoading(false);
  
      if (err.response) {
        alert(`❌ Error: ${err.response.data.error || "Registration failed."}`);
      } else if (err.request) {
        alert("⚠️ No response from server. Please check if backend is running.");
      } else {
        alert("❗ Unexpected error occurred. Please try again.");
      }
    }
  };
  

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="form-section">
            <h3>Personal Information</h3>
            <div className="form-row">
              <div className="inputBox">
                <input
                  type="text"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  required="required"
                />
                <span className={errors.first_name ? "error" : ""}>First Name</span>
                {errors.first_name && <div className="error-message">{errors.first_name}</div>}
              </div>

              <div className="inputBox">
                <input
                  type="text"
                  name="middle_name"
                  value={formData.middle_name}
                  onChange={handleChange}
                  required="required"
                />
                <span className={errors.middle_name ? "error" : ""}>MI </span>
                {errors.middle_name && <div className="error-message">{errors.middle_name}</div>}
              </div>

              <div className="inputBox">
                <input
                  type="text"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  required="required"
                />
                <span className={errors.last_name ? "error" : ""}>Last Name</span>
                {errors.last_name && <div className="error-message">{errors.last_name}</div>}
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="form-section">
            <h3>Contact Information</h3>
            <div className="inputBox">
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required="required"
              />
              <span className={errors.email ? "error" : ""}>Email Address</span>
              {errors.email && <div className="error-message">{errors.email}</div>}
            </div>

            <div className="form-row">
              <div className="inputBox">
                <input
                  type="text"
                  name="student_id"
                  value={formData.student_id}
                  onChange={handleChange}
                  required="required"
                />
                <span className={errors.student_id ? "error" : ""}>Student ID</span>
                {errors.student_id && <div className="error-message">{errors.student_id}</div>}
              </div>

              <div className="inputBox">
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required="required"
                />
                <span className={errors.phone ? "error" : ""}>Phone Number</span>
                {errors.phone && <div className="error-message">{errors.phone}</div>}
              </div>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="form-section">
            <h3>Academic Information</h3>
            <div className="form-row">
              <div className="inputBox">
                <select
                  name="course"
                  value={formData.course}
                  onChange={handleChange}
                  required="required"
                >
                  <option value="">Select Course</option>
                  <option value="Computer Science">Computer Science</option>
                  <option value="Information Technology">Information Technology</option>
                  <option value="Business Administration">Business Administration</option>
                  <option value="Education">Education</option>
                  <option value="Engineering">Engineering</option>
                </select>
                <span className={errors.course ? "error" : ""}>Course</span>
                {errors.course && <div className="error-message">{errors.course}</div>}
              </div>

              <div className="inputBox">
                <select
                  name="year"
                  value={formData.year}
                  onChange={handleChange}
                  required="required"
                >
                  <option value="">Select Year Level</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                </select>
                <span className={errors.year ? "error" : ""}>Year Level</span>
                {errors.year && <div className="error-message">{errors.year}</div>}
              </div>
            </div>

            <div className="form-row">
              <div className="inputBox">
                <select
                  name="semester"
                  value={formData.semester}
                  onChange={handleChange}
                  required="required"
                >
                  <option value="">Select Semester</option>
                  <option value="1st Semester">1st Semester</option>
                  <option value="2nd Semester">2nd Semester</option>
                </select>
                <span className={errors.semester ? "error" : ""}>Semester</span>
                {errors.semester && <div className="error-message">{errors.semester}</div>}
              </div>

              <div className="inputBox">
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  required="required"
                />
                <span className={errors.city ? "error" : ""}>City</span>
                {errors.city && <div className="error-message">{errors.city}</div>}
              </div>
            </div>
          </div>
        );
      case 4:
        return (
          <div className="form-section">
            <h3>Security</h3>
            <div className="form-row">
              <div className="inputBox">
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required="required"
                />
                <span className={errors.password ? "error" : ""}>Password</span>
                {errors.password && <div className="error-message">{errors.password}</div>}
              </div>

              <div className="inputBox">
                <input
                  type="password"
                  name="confirm_password"
                  value={formData.confirm_password}
                  onChange={handleChange}
                  required="required"
                />
                <span className={errors.confirm_password ? "error" : ""}>Confirm Password</span>
                {errors.confirm_password && <div className="error-message">{errors.confirm_password}</div>}
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="container">
      <div className="Logo">
        <img src={cpsuLogo} alt="CPSU Logo" />
      </div>
      
      <div className="card">
        <a className="register">Student Registration</a>
        <p className="step-info">Step {currentStep} of 4: {steps[currentStep - 1].title}</p>

        {/* Step Progress Indicator */}
        <div className="step-progress">
          {steps.map((step, index) => (
            <div
              key={step.number}
              className={`step-item ${currentStep > step.number ? 'completed' : currentStep === step.number ? 'active' : 'pending'}`}
            >
              <div className="step-circle">
                {currentStep > step.number ? (
                  <span className="check">✓</span>
                ) : (
                  <span className="step-number">{step.number}</span>
                )}
              </div>
              <span className="step-title">{step.title}</span>
            </div>
          ))}
        </div>

        {errors.general && <div className="error-message general-error">{errors.general}</div>}

        <form
          onSubmit={
            currentStep === 4
              ? handleSubmit
              : (e) => {
                  e.preventDefault();
                  nextStep();
                }
          }
          className="registration-form"
        >
          {renderStepContent()}

          <div className="form-navigation">
            {currentStep > 1 && (
              <button type="button" className="nav-button prev-button" onClick={prevStep}>← Previous</button>
            )}
            <button type="submit" className={`nav-button ${currentStep === 4 ? "register-button" : "next-button"}`} disabled={isLoading}>
              {isLoading ? "Processing..." : currentStep === 4 ? "Complete Registration" : "Next →"}
            </button>
          </div>
        </form>

        <p className="switch-text">
          Already have an account?{" "}
          <Link to="/login" className="login-link">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;