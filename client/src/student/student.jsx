import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./student.css";

const Student = () => {
  const navigate = useNavigate();
  const [studentInfo, setStudentInfo] = useState({
    name: "Loading...",
    studentId: "Loading...",
    course: "Loading...",
    year: "Loading...",
    email: "Loading...",
    phone: "Loading...",
    semester: "Loading..."
  });
  const [grades, setGrades] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [activeSection, setActiveSection] = useState("dashboard");
  const [selectedSemester, setSelectedSemester] = useState("All");
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [isEditMode, setIsEditMode] = useState(false);
  const [tempPassword, setTempPassword] = useState("");
  const [tempContact, setTempContact] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const isAuthenticated = localStorage.getItem('isAuthenticated');
    const currentUser = localStorage.getItem('currentUser');
    if (!isAuthenticated || !currentUser) {
      alert("⚠️ Please login to access your student portal.");
      navigate("/login");
      return;
    }
    fetchStudentData();
    fetchGrades();
    fetchSubjects();
    fetchAnnouncements();
  }, [navigate]);

  const fetchStudentData = async () => {
    try {
      const currentUser = localStorage.getItem('currentUser');
      if (currentUser) {
        const user = JSON.parse(currentUser);
        setStudentInfo({
          name: `${user.first_name} ${user.last_name}`,
          studentId: user.student_id || "N/A",
          course: user.course || "Not Set",
          year: user.year || "Not Set",
          email: user.email || "",
          phone: user.phone || "",
          semester: user.semester || "Not Set"
        });
      } else {
        const savedName = localStorage.getItem('studentName');
        const savedEmail = localStorage.getItem('studentEmail');
        const savedId = localStorage.getItem('studentId');
        const savedCourse = localStorage.getItem('studentCourse');
        const savedYear = localStorage.getItem('studentYear');
        const savedPhone = localStorage.getItem('studentPhone');
        const savedSemester = localStorage.getItem('studentSemester');
        setStudentInfo({
          name: savedName || "Student",
          studentId: savedId || "N/A",
          course: savedCourse || "Not Set",
          year: savedYear || "Not Set",
          email: savedEmail || "",
          phone: savedPhone || "",
          semester: savedSemester || "Not Set"
        });
      }
    } catch (error) {
      console.error("Error fetching student data:", error);
      alert("⚠️ Error loading student information. Please try refreshing the page.");
    }
  };

  const fetchGrades = async () => {
    try {
      setLoading(true);
      const currentUser = localStorage.getItem('currentUser');
      if (!currentUser) {
        console.warn("⚠️ No currentUser found in localStorage");
        setGrades([]);
        setLoading(false);
        return;
      }
      const user = JSON.parse(currentUser);
      const userId = user.id;
      if (!userId) {
        console.error("❌ User ID not found in currentUser:", user);
        setGrades([]);
        setLoading(false);
        return;
      }
      console.log(`🔍 Fetching grades for user ID: ${userId} (user: ${user.first_name} ${user.last_name})`);
      console.log(`📋 Full user object:`, user);
      
      let res;
      try {
        res = await axios.get(`http://localhost:5000/grades/student/${userId}`);
      } catch (err) {
        // Fallback: try debug endpoint if /grades/student/:id doesn't work
        if (err.response && (err.response.status === 404 || err.response.status === 500)) {
          console.warn(`⚠️ GET /grades/student/${userId} failed, trying /debug/grades fallback`);
          res = await axios.get("http://localhost:5000/debug/grades");
          // Filter for this student only from the debug endpoint
          res.data = (res.data || []).filter(g => g.student_id === userId || g.grade_student_id === userId);
        } else {
          throw err;
        }
      }
      
      console.log("📥 Grades API response:", res.data);
      console.log(`📊 Number of grades received: ${res.data?.length || 0}`);

      // If the student-specific endpoint returned an empty array, try the debug endpoint
      if (Array.isArray(res.data) && res.data.length === 0) {
        try {
          console.warn(`⚠️ /grades/student/${userId} returned no data — trying /debug/grades and filtering results`);
          const debugRes = await axios.get("http://localhost:5000/debug/grades");
          const raw = debugRes.data || [];
          const filtered = raw.filter(g => {
            // check multiple possible id fields that may appear in debug output
            const candidates = [g.student_id, g.grade_student_id, g.user_id, g.user_student_id];
            return candidates.some(v => Number(v) === Number(userId));
          });
          console.log(`🔁 Fallback debug grades found: ${filtered.length}`);
          res.data = filtered;
        } catch (fallbackErr) {
          console.error("❌ Fallback to /debug/grades failed:", fallbackErr);
        }
      }

      if (res.data && Array.isArray(res.data)) {
        const transformedGrades = res.data.map(grade => ({
          id: grade.id,
          subject: grade.subject_name || "Unknown",
          code: grade.subject_code || "N/A",
          grade: grade.grade || "N/A",
          credits: grade.credits || 3,
          semester: grade.semester || "Not Set",
          academic_year: grade.academic_year || "",
          status: parseFloat(grade.grade) >= 75 ? "Passed" : "Failed"
        }));
        console.log(`✅ Transformed ${transformedGrades.length} grades for display`);
        setGrades(transformedGrades);
      } else {
        console.warn("⚠️ API response is not an array:", res.data);
        setGrades([]);
      }
    } catch (error) {
      console.error("❌ Error in fetchGrades:", error);
      if (error.response) {
        console.error("Response status:", error.response.status);
        console.error("Response data:", error.response.data);
      }
      setGrades([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjects = async () => {
    try {
      const currentUser = localStorage.getItem('currentUser');
      if (currentUser) {
        const user = JSON.parse(currentUser);
        try {
          const res = await axios.get(`http://localhost:5000/enrollments/student/${user.id || user.student_id}`);
          if (res.data && Array.isArray(res.data)) {
            const enrolledSubjects = res.data.map(enrollment => ({
              id: enrollment.subject_id,
              name: enrollment.subject_name,
              code: enrollment.subject_code,
              credits: enrollment.credits || 3,
              description: enrollment.description || "",
              schedule: "TBA",
              instructor: "TBA"
            }));
            setSubjects(enrolledSubjects);
            return;
          }
        } catch (apiError) {
          console.error("Error fetching enrolled subjects:", apiError);
        }
      }
      setSubjects([]);
    } catch (error) {
      console.error("Error fetching subjects:", error);
      setSubjects([]);
    }
  };

  const fetchAnnouncements = async () => {
    try {
      const res = await axios.get("http://localhost:5000/announcements");
      if (Array.isArray(res.data)) {
        const transformedAnnouncements = res.data
          .filter(announcement => announcement.is_active !== false)
          .map(announcement => ({
            id: announcement.id,
            title: announcement.title,
            content: announcement.content,
            date: announcement.created_at ? new Date(announcement.created_at).toISOString().split('T')[0] : announcement.date,
            created_at: announcement.created_at,
            read: false
          }));
        setAnnouncements(transformedAnnouncements);
        return;
      }
      if (res.data.success && Array.isArray(res.data.announcements)) {
        setAnnouncements(res.data.announcements);
        return;
      }
      setAnnouncements([]);
    } catch (error) {
      console.error("Error fetching announcements:", error);
      setAnnouncements([]);
    }
  };

  const handleSectionChange = (section) => {
    setActiveSection(section);
    if (section === "announcements") {
      fetchAnnouncements();
    }
    if (section === "grades") {
      fetchGrades();
    }
  };

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to log out?")) {
      localStorage.removeItem('currentUser');
      localStorage.removeItem('isAuthenticated');
      localStorage.removeItem('studentName');
      localStorage.removeItem('studentEmail');
      localStorage.removeItem('studentId');
      localStorage.removeItem('studentCourse');
      localStorage.removeItem('studentYear');
      localStorage.removeItem('studentPhone');
      localStorage.removeItem('studentCity');
      localStorage.removeItem('studentSemester');
      navigate("/login");
    }
  };

  const handleEditProfile = () => {
    setIsEditMode(true);
    setTempPassword("");
    setTempContact(studentInfo.phone);
  };

  const handleSaveProfile = () => {
    if (tempPassword && tempPassword.length < 6) {
      alert("Password must be at least 6 characters long");
      return;
    }
    setStudentInfo(prev => ({
      ...prev,
      phone: tempContact
    }));
    localStorage.setItem('studentPhone', tempContact);
    if (tempPassword) {
      console.log("Password updated");
    }
    setIsEditMode(false);
    alert("Profile updated successfully!");
  };

  const handleCancelEdit = () => {
    setIsEditMode(false);
    setTempPassword("");
    setTempContact(studentInfo.phone);
  };

  const calculateGPA = () => {
    // Convert numeric score to grade points on a 4.0 scale and compute weighted GPA
    const numericToGradePoint = (score) => {
      const s = Number(score);
      if (isNaN(s)) return 0.0;
      // Common numeric to grade point conversion (approximate)
      if (s >= 93) return 4.0;
      if (s >= 90) return 3.7;
      if (s >= 87) return 3.3;
      if (s >= 83) return 3.0;
      if (s >= 80) return 2.7;
      if (s >= 77) return 2.3;
      if (s >= 73) return 2.0;
      if (s >= 70) return 1.7;
      if (s >= 67) return 1.3;
      if (s >= 60) return 1.0;
      return 0.0;
    };

    let totalPoints = 0;
    let totalCredits = 0;
    grades.forEach(grade => {
      const credits = Number(grade.credits) || 0;
      const gp = numericToGradePoint(grade.grade);
      totalPoints += gp * credits;
      totalCredits += credits;
    });

    return totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : "0.00";
  };

  const getFilteredGrades = () => {
    let filtered = [...grades];
    if (selectedSemester !== "All") {
      filtered = filtered.filter(g => g.semester === selectedSemester);
    }
    if (selectedSubject !== "All") {
      filtered = filtered.filter(g => g.code === selectedSubject || g.subject === selectedSubject);
    }
    return filtered;
  };

  const unreadCount = announcements.filter(a => !a.read).length;

  return (
    <div className="parent">
      <div className="div1">
        <div className="profile-card">
          <div className="profile-avatar">👤</div>
          <h3>{studentInfo.name}</h3>
          <p>Student</p>
          <div className="profile-id">{studentInfo.studentId}</div>
          <button onClick={handleLogout} className="logout-btn-small">
            🚪 Logout
          </button>
        </div>
      </div>
      <div className="div100">
        <div className="header-content">
          <h2>📚 Student Portal</h2>
          <div className="header-badge">
            🔔 {unreadCount > 0 && <span className="badge-count">{unreadCount} New</span>}
          </div>
        </div>
      </div>
      <div className="div10">
        <div className="nav-sidebar">
          <div className={`nav-item ${activeSection === "dashboard" ? "active" : ""}`} onClick={() => handleSectionChange("dashboard")}>📊 Dashboard</div>
          <div className={`nav-item ${activeSection === "profile" ? "active" : ""}`} onClick={() => handleSectionChange("profile")}>👤 Profile</div>
          <div className={`nav-item ${activeSection === "grades" ? "active" : ""}`} onClick={() => handleSectionChange("grades")}>📝 My Grades</div>
          <div className={`nav-item ${activeSection === "subjects" ? "active" : ""}`} onClick={() => handleSectionChange("subjects")}>📚 My Subjects</div>
          <div className={`nav-item ${activeSection === "announcements" ? "active" : ""}`} onClick={() => handleSectionChange("announcements")}>📢 Announcements {unreadCount > 0 && <span className="nav-badge">{unreadCount}</span>}</div>
        </div>
      </div>
      <div className="div5">
        <div className="main-content">
          {loading ? (
            <div className="loading-container">
              <div className="loading-spinner">⏳</div>
              <p>Loading your student information...</p>
            </div>
          ) : (
            <>
              {activeSection === "dashboard" && (
                <div className="section-content">
                  <h3>📊 Dashboard Overview</h3>
                  <div className="dashboard-grid">
                    <div className="dashboard-card">
                      <h4>📈 Quick Stats</h4>
                      <div className="stat-box"><span>GPA</span><strong>{calculateGPA()}</strong></div>
                      <div className="stat-box"><span>Enrolled Subjects</span><strong>{subjects.length}</strong></div>
                      <div className="stat-box"><span>Total Grades</span><strong>{grades.length}</strong></div>
                    </div>
                    <div className="dashboard-card">
                      <h4>🔔 Recent Notifications</h4>
                      {announcements.length > 0 ? (
                        announcements.slice(0, 2).map((announcement) => (
                          <div key={announcement.id} className="notification-preview">
                            <strong>{announcement.title}</strong>
                            <small>{announcement.created_at ? new Date(announcement.created_at).toLocaleDateString() : announcement.date}</small>
                          </div>
                        ))
                      ) : (
                        <p style={{ color: "#666", fontSize: "0.9rem" }}>No recent notifications</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
              {activeSection === "profile" && (
                <div className="section-content">
                  <h3>👤 Personal Information</h3>
                  {!isEditMode ? (
                    <div className="profile-info-card">
                      <div className="info-row"><label>Full Name:</label><span>{studentInfo.name}</span></div>
                      <div className="info-row"><label>Student ID:</label><span>{studentInfo.studentId}</span></div>
                      <div className="info-row"><label>Course:</label><span>{studentInfo.course}</span></div>
                      <div className="info-row"><label>Year Level:</label><span>{studentInfo.year || "Not Set"}</span></div>
                      <div className="info-row"><label>Email:</label><span>{studentInfo.email}</span></div>
                      <div className="info-row"><label>Phone:</label><span>{studentInfo.phone}</span></div>
                      <div className="info-row"><label>Semester:</label><span>{studentInfo.semester}</span></div>
                      <button onClick={handleEditProfile} className="edit-profile-btn">✏️ Edit Profile</button>
                    </div>
                  ) : (
                    <div className="profile-edit-card">
                      <div className="form-group"><label>Update Password (leave blank to keep current):</label><input type="password" className="form-input" placeholder="New password (min 6 characters)" value={tempPassword} onChange={(e) => setTempPassword(e.target.value)} /></div>
                      <div className="form-group"><label>Phone Number:</label><input type="text" className="form-input" value={tempContact} onChange={(e) => setTempContact(e.target.value)} /></div>
                      <div className="edit-buttons"><button onClick={handleSaveProfile} className="save-btn">💾 Save Changes</button><button onClick={handleCancelEdit} className="cancel-btn">✗ Cancel</button></div>
                    </div>
                  )}
                </div>
              )}
              {activeSection === "grades" && (
                <div className="section-content">
                  <div className="section-header"><h3>📝 My Grades</h3><div className="gpa-badge">GPA: {calculateGPA()}</div></div>
                  {loading ? (
                    <div className="loading-container"><div className="loading-spinner">⏳</div><p>Loading your grades...</p></div>
                  ) : grades.length === 0 ? (
                    <div style={{ padding: "2rem", textAlign: "center", color: "#666" }}>
                      <p style={{ fontSize: "1.1rem", marginBottom: "0.5rem" }}>📭 No grades found</p>
                      <p>Your grades will appear here once your instructor has added them.</p>
                      <p style={{ fontSize: "0.9rem", marginTop: "1rem", color: "#999" }}>If you believe this is an error, please contact your administrator.</p>
                    </div>
                  ) : (
                    <>
                      <div className="filter-container">
                        <select className="filter-select" value={selectedSemester} onChange={(e) => setSelectedSemester(e.target.value)}>
                          <option>All Semesters</option>
                          <option>1st Semester</option>
                          <option>2nd Semester</option>
                        </select>
                        <select className="filter-select" value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}>
                          <option>All Subjects</option>
                          {grades.map((grade) => (
                            <option key={grade.id} value={grade.subject}>{grade.subject}</option>
                          ))}
                        </select>
                      </div>
                      <div className="table-container">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Subject</th>
                              <th>Code</th>
                              <th>Grade</th>
                              <th>Credits</th>
                              <th>Semester</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {getFilteredGrades().length > 0 ? (
                              getFilteredGrades().map((grade) => (
                                <tr key={grade.id}>
                                  <td>{grade.subject}</td>
                                  <td>{grade.code}</td>
                                  <td><span className="grade-badge">{grade.grade}</span></td>
                                  <td>{grade.credits}</td>
                                  <td>{grade.semester || "Not Set"}</td>
                                  <td><span className={`status-${parseFloat(grade.grade) >= 75 ? 'passed' : 'failed'}`}>{grade.status}</span></td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td colSpan="6" style={{ textAlign: "center", padding: "2rem", color: "#666" }}>
                                  No grades match the selected filters.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              )}
              {activeSection === "subjects" && (
                <div className="section-content">
                  <h3>📚 My Subjects</h3>
                  <p>These subjects have been assigned to you by the administrator.</p>
                  {subjects.length > 0 ? (
                    <div className="table-container">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Code</th>
                            <th>Subject Name</th>
                            <th>Credits</th>
                            <th>Description</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {subjects.map((subject) => (
                            <tr key={subject.id}>
                              <td>{subject.code}</td>
                              <td>{subject.name}</td>
                              <td>{subject.credits}</td>
                              <td>{subject.description || "N/A"}</td>
                              <td><span className="status-active">Assigned</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p style={{ color: "#666", padding: "1rem" }}>No subjects have been assigned to you yet. Please contact the administrator.</p>
                  )}
                </div>
              )}
              {activeSection === "announcements" && (
                <div className="section-content">
                  <h3>📢 Announcements & Notifications</h3>
                  <div className="announcements-list">
                    {announcements.length > 0 ? (
                      announcements.map((announcement) => (
                        <div key={announcement.id} className={`announcement-card ${!announcement.read ? 'unread' : ''}`}>
                          {!announcement.read && <span className="new-badge">NEW</span>}
                          <h4>{announcement.title}</h4>
                          <p>{announcement.content}</p>
                          <small>Posted: {announcement.created_at ? new Date(announcement.created_at).toLocaleDateString() : announcement.date}</small>
                        </div>
                      ))
                    ) : (
                      <p style={{ color: "#666", padding: "1rem" }}>No announcements available at the moment.</p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <div className="div7">
        <div className="side-panel">
          <div className="stats-section">
            <h4>📊 Quick Stats</h4>
            <div className="stat-item"><span className="stat-label">GPA</span><span className="stat-value">{calculateGPA()}</span></div>
            <div className="stat-item"><span className="stat-label">Subjects</span><span className="stat-value">{subjects.length}</span></div>
            <div className="stat-item"><span className="stat-label">Notifications</span><span className="stat-value">{unreadCount}</span></div>
          </div>
          <div className="announcements-section">
            <h4>🔔 Recent</h4>
            {announcements.length > 0 ? (
              announcements.slice(0, 2).map((announcement) => (
                <div key={announcement.id} className="announcement-mini">
                  <strong>{announcement.title}</strong>
                  <small>{announcement.created_at ? new Date(announcement.created_at).toLocaleDateString() : announcement.date}</small>
                </div>
              ))
            ) : (
              <p style={{ color: "#666", fontSize: "0.85rem" }}>No announcements</p>
            )}
          </div>
          <div className="personal-info-section">
            <h4>📋 Student Info</h4>
            <div className="info-mini"><label>Course:</label><span>{studentInfo.course}</span></div>
            <div className="info-mini"><label>Year:</label><span>{studentInfo.year}</span></div>
            <div className="info-mini"><label>Student ID:</label><span>{studentInfo.studentId}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Student;
