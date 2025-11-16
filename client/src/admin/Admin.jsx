import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./Admin.css";
import { useNotification } from "../hooks/useNotification";
import NotificationContainer from "../components/NotificationContainer";
import normalizeSubject from "../utils/normalizeSubject";

const Admin = () => {
  const { notifications, success, error, warning, info, removeNotification } = useNotification();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profileImage, setProfileImage] = useState(null);
  const [adminName, setAdminName] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);
  const [tempName, setTempName] = useState("");
  const [activeSection, setActiveSection] = useState("dashboard");
  const [subjects, setSubjects] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  
  // Student management states
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCourse, setFilterCourse] = useState("All");
  
  // Form state for adding/editing students
  const [formData, setFormData] = useState({
    first_name: "",
    middle_name: "",
    last_name: "",
    email: "",
    password: "",
    student_id: "",
    phone: "",
    course: "",
    year: "",
    semester: "",
    city: ""
  });

  // Subject management states
  const [showAddSubjectForm, setShowAddSubjectForm] = useState(false);
  const [showEditSubjectForm, setShowEditSubjectForm] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [subjectFormData, setSubjectFormData] = useState({
    name: "",
    code: "",
    credits: "",
    description: ""
  });

  // Announcement management states
  const [showAddAnnouncementForm, setShowAddAnnouncementForm] = useState(false);
  const [showEditAnnouncementForm, setShowEditAnnouncementForm] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);
  const [announcementFormData, setAnnouncementFormData] = useState({
    title: "",
    content: "",
    priority: "medium"
  });

  // Grade management states
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [grades, setGrades] = useState([]);
  const [showAddGradeForm, setShowAddGradeForm] = useState(false);
  const [showEditGradeForm, setShowEditGradeForm] = useState(false);
  const [editingGrade, setEditingGrade] = useState(null);
  const [viewMode, setViewMode] = useState("select"); // "select", "view", "analytics"
  const [filteredGrades, setFilteredGrades] = useState([]);
  const [gradeFormData, setGradeFormData] = useState({
    student_id: "",
    subject_id: "",
    grade: "",
    semester: "",
    academic_year: ""
  });

  // Enrolled students per subject
  const [enrolledStudentsBySubject, setEnrolledStudentsBySubject] = useState({});
  const [selectedSubjectForStudents, setSelectedSubjectForStudents] = useState("");
  
  // Subject assignment modal
  const [showAssignSubjectModal, setShowAssignSubjectModal] = useState(false);
  const [selectedStudentForSubjects, setSelectedStudentForSubjects] = useState(null);
  const [studentEnrolledSubjects, setStudentEnrolledSubjects] = useState([]);
  const [studentAvailableSubjects, setStudentAvailableSubjects] = useState([]);
  
  // Bulk subject assignment
  const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);
  const [selectedStudentsForBulk, setSelectedStudentsForBulk] = useState([]);
  const [selectedSubjectsForBulk, setSelectedSubjectsForBulk] = useState([]);
  const [isBulkAssigning, setIsBulkAssigning] = useState(false);
  
  const navigate = useNavigate();

  // ✅ Fetch data when component mounts
  useEffect(() => {
    fetchStudents();
    fetchSubjects();
    fetchAnnouncements();
    fetchRecentActivities();
  }, []);

  // ✅ Fetch all student records from backend
  const fetchStudents = async () => {
    try {
      const res = await axios.get("http://localhost:5000/users");
      console.log("✅ Students fetched:", res.data);
      setStudents(res.data);
    } catch (error) {
      console.error("❌ Error fetching students:", error);
      error("Failed to load students. Please check your backend server.");
    } finally {
      setLoading(false);
    }
  };

  // ✅ Handle profile image upload
  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Check if file is an image
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setProfileImage(e.target.result);
          // Store in localStorage for persistence
          localStorage.setItem('adminProfileImage', e.target.result);
        };
        reader.readAsDataURL(file);
      } else {
        warning('Please select a valid image file.');
      }
    }
  };

  // ✅ Load profile image and name from localStorage on component mount
  useEffect(() => {
    const savedImage = localStorage.getItem('adminProfileImage');
    const savedName = localStorage.getItem('adminName');
    if (savedImage) {
      setProfileImage(savedImage);
    }
    if (savedName) {
      setAdminName(savedName);
    }
  }, []);

  // ✅ Prevent body scroll when modal is open
  useEffect(() => {
    const hasOpenModal = showAddForm || showEditForm || showAddSubjectForm || 
                         showEditSubjectForm || showAddAnnouncementForm || showEditAnnouncementForm ||
                         showAddGradeForm || showEditGradeForm;
    
    if (hasOpenModal) {
      document.body.style.overflow = 'hidden';
      document.body.classList.add('modal-open');
    } else {
      document.body.style.overflow = '';
      document.body.classList.remove('modal-open');
    }
    
    return () => {
      document.body.style.overflow = '';
      document.body.classList.remove('modal-open');
    };
  }, [showAddForm, showEditForm, showAddSubjectForm, showEditSubjectForm, 
      showAddAnnouncementForm, showEditAnnouncementForm, showAddGradeForm, showEditGradeForm]);

  // ✅ Handle edit mode toggle
  const handleEditToggle = () => {
    if (!isEditMode) {
      setTempName(adminName);
    }
    setIsEditMode(!isEditMode);
  };

  // ✅ Handle save changes
  const handleSaveChanges = () => {
    if (tempName.trim()) {
      setAdminName(tempName.trim());
      localStorage.setItem('adminName', tempName.trim());
    }
    setIsEditMode(false);
  };

  // ✅ Handle cancel changes
  const handleCancelChanges = () => {
    setTempName(adminName);
    setIsEditMode(false);
  };

  // ✅ Handle name input change
  const handleNameChange = (e) => {
    setTempName(e.target.value);
  };

  // ✅ Handle enter key press for name input
  const handleNameKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSaveChanges();
    } else if (e.key === 'Escape') {
      handleCancelChanges();
    }
  };

  // ✅ Fetch subjects/courses
  const fetchSubjects = async () => {
    try {
      const res = await axios.get("http://localhost:5000/subjects");
      console.log("✅ Subjects fetched:", res.data);
      if (res.data && res.data.length > 0) {
        console.log("📋 First subject structure:", res.data[0]);
        console.log("📋 Subject fields:", Object.keys(res.data[0]));
        res.data.forEach((subject, index) => {
          console.log(`📋 Subject ${index + 1}:`, {
            id: subject.id,
            name: subject.name,
            code: subject.code,
            credits: subject.credits,
            description: subject.description,
            allKeys: Object.keys(subject)
          });
        });
      }
      // Normalize subject objects so the UI always reads the same keys.
      // Backend may return fields like subject_name / subject_code or name / code.
      // Use reusable normalizer for consistency
      const normalized = (res.data || []).map((s) => normalizeSubject(s));
      setSubjects(normalized);
    } catch (error) {
      console.error("❌ Error fetching subjects:", error);
      setSubjects([]);
    }
  };

  // ✅ Fetch enrolled students for a subject
  const fetchEnrolledStudents = async (subjectId) => {
    try {
      const res = await axios.get(`http://localhost:5000/enrollments/subject/${subjectId}`);
      console.log("✅ Enrolled students fetched:", res.data);
      setEnrolledStudentsBySubject(prev => ({
        ...prev,
        [subjectId]: res.data || []
      }));
    } catch (error) {
      console.error("❌ Error fetching enrolled students:", error);
      setEnrolledStudentsBySubject(prev => ({
        ...prev,
        [subjectId]: []
      }));
    }
  };

    // ✅ Handle adding grade for enrolled student from subjects section
    const handleAddGradeForEnrolledStudent = (studentId, subjectId) => {
      setGradeFormData({
        student_id: studentId,
        subject_id: subjectId,
        grade: "",
        semester: "",
        academic_year: ""
      });
      setShowAddGradeForm(true);
    };

    // ✅ Handle adding grade from Students section
    const handleAddGradeForStudent = (student) => {
      setGradeFormData({
        student_id: student.id,
        subject_id: "",
        grade: "",
        semester: student.semester || "",
        academic_year: "",
      });
      setShowAddGradeForm(true);
    };

  // ✅ Handle assign subjects to student
  const handleAssignSubjects = async (student) => {
    setSelectedStudentForSubjects(student);
    setShowAssignSubjectModal(true);
    
    try {
      // Fetch enrolled subjects for this student and normalize results
      const enrolledRes = await axios.get(`http://localhost:5000/enrollments/student/${student.id}`);
      const normalizedEnrolled = (enrolledRes.data || []).map((e) => ({
        // enrollment row contains subject fields aliased as subject_name/subject_code
        id: e.id ?? null,
        subject_id: e.subject_id ?? e.subjectId ?? e.id ?? null,
        subject_name: e.subject_name ?? e.name ?? e.subjectName ?? "",
        subject_code: e.subject_code ?? e.code ?? e.subjectCode ?? "",
        credits: e.credits ?? e.credit ?? "",
        description: e.description ?? e.desc ?? e.details ?? "",
        // keep any other enrollment metadata
        enrolled_at: e.enrolled_at ?? e.created_at ?? null
      }));
      setStudentEnrolledSubjects(normalizedEnrolled);

      // Fetch available subjects (not enrolled) and normalize
      const availableRes = await axios.get(`http://localhost:5000/subjects/available/${student.id}`);
      setStudentAvailableSubjects((availableRes.data || []).map(normalizeSubject));
    } catch (error) {
      console.error("Error fetching student subjects:", error);
      setStudentEnrolledSubjects([]);
      setStudentAvailableSubjects([]);
    }
  };

  // ✅ Assign subject to student
  const handleAssignSubjectToStudent = async (subjectId) => {
    if (!selectedStudentForSubjects) return;

    try {
      const res = await axios.post("http://localhost:5000/enrollments", {
        student_id: selectedStudentForSubjects.id,
        subject_id: subjectId
      });

      if (res.data.success) {
        success("Subject assigned successfully!");
        // Refresh the lists
        const enrolledRes = await axios.get(`http://localhost:5000/enrollments/student/${selectedStudentForSubjects.id}`);
        setStudentEnrolledSubjects(enrolledRes.data || []);
        
        const availableRes = await axios.get(`http://localhost:5000/subjects/available/${selectedStudentForSubjects.id}`);
        setStudentAvailableSubjects(availableRes.data || []);
      } else {
        error("Failed to assign subject: " + res.data.message);
      }
    } catch (error) {
      console.error("Error assigning subject:", error);
      if (error.response?.status === 409) {
        warning("Student is already enrolled in this subject.");
      } else {
        error("Error assigning subject. Please try again.");
      }
    }
  };

  // ✅ Unassign subject from student
  const handleUnassignSubjectFromStudent = async (subjectId) => {
    if (!selectedStudentForSubjects) return;
    
    if (!window.confirm("Are you sure you want to remove this subject from the student?")) {
      return;
    }

    try {
      const res = await axios.delete(`http://localhost:5000/enrollments/${selectedStudentForSubjects.id}/${subjectId}`);

      if (res.data.success) {
        success("Subject removed successfully!");
        // Refresh the lists
        const enrolledRes = await axios.get(`http://localhost:5000/enrollments/student/${selectedStudentForSubjects.id}`);
        setStudentEnrolledSubjects(enrolledRes.data || []);
        
        const availableRes = await axios.get(`http://localhost:5000/subjects/available/${selectedStudentForSubjects.id}`);
        setStudentAvailableSubjects(availableRes.data || []);
      } else {
        error("Failed to remove subject: " + res.data.message);
      }
    } catch (error) {
      console.error("Error removing subject:", error);
      error("Error removing subject. Please try again.");
    }
  };

  // ✅ Bulk assign subjects to students
  const handleBulkAssignSubjects = async () => {
    if (selectedStudentsForBulk.length === 0 || selectedSubjectsForBulk.length === 0) {
      warning("Please select at least one student and one subject.");
      return;
    }

    if (!window.confirm(`Are you sure you want to assign ${selectedSubjectsForBulk.length} subject(s) to ${selectedStudentsForBulk.length} student(s)?`)) {
      return;
    }

    let successCount = 0;
    let failCount = 0;
    const errors = [];

    setIsBulkAssigning(true);

    try {
      // Assign each selected subject to each selected student
      for (const studentId of selectedStudentsForBulk) {
        for (const subjectId of selectedSubjectsForBulk) {
          try {
            const res = await axios.post("http://localhost:5000/enrollments", {
              student_id: studentId,
              subject_id: subjectId
            });

            if (res.data.success) {
              successCount++;
            } else {
              failCount++;
              if (!res.data.message.includes("already enrolled")) {
                errors.push(res.data.message);
              }
            }
          } catch (error) {
            if (error.response?.status !== 409) { // 409 = already enrolled, not a real error
              failCount++;
              errors.push(`Student ${studentId}, Subject ${subjectId}: ${error.response?.data?.message || error.message}`);
            } else {
              // Already enrolled - count as success (no need to re-enroll)
              successCount++;
            }
          }
        }
      }

      setIsBulkAssigning(false);

      // Show results
      let message = `✅ Successfully assigned ${successCount} enrollment(s).`;
      if (failCount > 0) {
        message += `\n⚠️ ${failCount} assignment(s) failed.`;
        if (errors.length > 0) {
          message += `\nErrors: ${errors.slice(0, 3).join(", ")}`;
        }
      }
      success(message.replace(/✅\s*/g, '').replace(/\n/g, ' '));

      // Reset selections and close modal
      setSelectedStudentsForBulk([]);
      setSelectedSubjectsForBulk([]);
      setShowBulkAssignModal(false);

      // Refresh students list if needed
      fetchStudents();
    } catch (error) {
      console.error("Error in bulk assignment:", error);
      setIsBulkAssigning(false);
      error("An error occurred during bulk assignment. Please try again.");
    }
  };

  // ✅ Toggle student selection for bulk assignment
  const toggleStudentForBulk = (studentId) => {
    setSelectedStudentsForBulk(prev => 
      prev.includes(studentId) 
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  // ✅ Toggle subject selection for bulk assignment
  const toggleSubjectForBulk = (subjectId) => {
    setSelectedSubjectsForBulk(prev => 
      prev.includes(subjectId) 
        ? prev.filter(id => id !== subjectId)
        : [...prev, subjectId]
    );
  };

  // ✅ Fetch announcements
  const fetchAnnouncements = async () => {
    try {
      const res = await axios.get("http://localhost:5000/announcements");
      console.log("✅ Announcements fetched:", res.data);
      setAnnouncements(res.data);
    } catch (error) {
      console.error("❌ Error fetching announcements:", error);
      // Fallback to mock data
      setAnnouncements([
        { id: 1, title: "Midterm Exam Schedule", content: "Midterm exams will be held next week", created_at: "2024-01-15" },
        { id: 2, title: "Library Hours Update", content: "Library will be open 24/7 during exam period", created_at: "2024-01-10" },
        { id: 3, title: "New Course Registration", content: "Registration for new courses is now open", created_at: "2024-01-08" }
      ]);
    }
  };

  // ✅ Fetch recent activities
  const fetchRecentActivities = async () => {
    try {
      // Mock data for now - replace with actual API call
      setRecentActivities([
        { id: 1, action: "New student registered", student: "John Doe", time: "2 hours ago" },
        { id: 2, action: "Grade updated", student: "Jane Smith", time: "4 hours ago" },
        { id: 3, action: "Subject assigned", student: "Mike Johnson", time: "6 hours ago" },
        { id: 4, action: "Student profile updated", student: "Sarah Wilson", time: "1 day ago" }
      ]);
    } catch (error) {
      console.error("❌ Error fetching recent activities:", error);
    }
  };

  // ✅ Handle section navigation
  const handleSectionChange = (section) => {
    setActiveSection(section);
  };

  // ✅ Handle admin logout
  const handleLogout = () => {
    if (window.confirm("Are you sure you want to log out?")) {
      navigate("/login");
    }
  };

  // ✅ Student Management Functions
  
  // Handle form input changes
  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Reset form data
  const resetForm = () => {
    setFormData({
      first_name: "",
      middle_name: "",
      last_name: "",
      email: "",
      password: "",
      student_id: "",
      phone: "",
      course: "",
      year: "",
      semester: "",
      city: ""
    });
  };

  // Add new student
  const handleAddStudent = async () => {
    try {
      // Validate required fields
      if (!formData.first_name || !formData.last_name || !formData.email || !formData.password || !formData.student_id) {
        warning("Please fill in all required fields (First Name, Last Name, Email, Password, Student ID)");
        return;
      }

      const res = await axios.post("http://localhost:5000/users", formData);
      if (res.data.success) {
        success("Student added successfully!");
        setShowAddForm(false);
        resetForm();
        fetchStudents(); // Refresh the list
      } else {
        error("Failed to add student: " + res.data.message);
      }
    } catch (error) {
      console.error("Error adding student:", error);
      if (error.response?.status === 400) {
        error("Invalid data. Please check all fields.");
      } else if (error.response?.status === 409) {
        warning("Student with this email or student ID already exists.");
      } else {
        error("Server error. Please try again later.");
      }
    }
  };

  // Edit student
  const handleEditStudent = (student) => {
    console.log("🔍 Editing student:", student);
    setEditingStudent(student);
    setFormData({
      first_name: student.first_name || "",
      middle_name: student.middle_name || "",
      last_name: student.last_name || "",
      email: student.email || "",
      password: "", // Don't pre-fill password
      student_id: student.student_id || "",
      phone: student.phone || "",
      course: student.course || "",
      year: student.year || "",
      semester: student.semester || "",
      city: student.city || ""
    });
    setShowEditForm(true);
  };

  // Update student
  const handleUpdateStudent = async () => {
    try {
      if (!editingStudent) return;

      // Validate required fields
      if (!formData.first_name || !formData.last_name || !formData.email || !formData.student_id) {
        warning("Please fill in all required fields (First Name, Last Name, Email, Student ID)");
        return;
      }

      const updateData = { ...formData };
      // Only include password if it's provided and not empty
      if (!updateData.password || updateData.password.trim() === "") {
        delete updateData.password;
      }

      console.log("Updating student:", editingStudent.id, updateData);
      const res = await axios.put(`http://localhost:5000/users/${editingStudent.id}`, updateData);
      if (res.data.success) {
        success("Student updated successfully!");
        setShowEditForm(false);
        setEditingStudent(null);
        resetForm();
        fetchStudents(); // Refresh the list
      } else {
        error("Failed to update student: " + res.data.message);
      }
    } catch (error) {
      console.error("Error updating student:", error);
      if (error.response?.status === 400) {
        error("Invalid data. Please check all fields.");
      } else if (error.response?.status === 404) {
        error("Student not found.");
      } else if (error.response?.status === 409) {
        warning("Email or Student ID already exists for another student.");
      } else {
        error("Server error. Please try again later.");
      }
    }
  };

  // Delete student
  const handleDeleteStudent = async (studentId, studentName) => {
    if (window.confirm(`Are you sure you want to delete student "${studentName}"? This action cannot be undone.`)) {
      try {
        const res = await axios.delete(`http://localhost:5000/users/${studentId}`);
        if (res.data.success) {
          success("Student deleted successfully!");
          fetchStudents(); // Refresh the list
        } else {
          error("Failed to delete student: " + res.data.message);
        }
      } catch (error) {
        console.error("Error deleting student:", error);
        if (error.response?.status === 404) {
          error("Student not found.");
        } else {
          error("Server error. Please try again later.");
        }
      }
    }
  };

  // Filter students based on search term and course
  const getFilteredStudents = () => {
    let filtered = students;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(student => 
        student.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.student_id?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by course
    if (filterCourse !== "All") {
      filtered = filtered.filter(student => student.course === filterCourse);
    }

    return filtered;
  };

  // Get unique courses for filter dropdown
  const getUniqueCourses = () => {
    const courses = [...new Set(students.map(student => student.course).filter(Boolean))];
    return courses;
  };

  // ✅ SUBJECT MANAGEMENT FUNCTIONS

  // Handle subject form input changes
  const handleSubjectFormChange = (e) => {
    const { name, value } = e.target;
    setSubjectFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Reset subject form data
  const resetSubjectForm = () => {
    setSubjectFormData({
      name: "",
      code: "",
      credits: "",
      description: ""
    });
  };

  // Add new subject
  const handleAddSubject = async () => {
    try {
      if (!subjectFormData.name || !subjectFormData.code || !subjectFormData.credits) {
        warning("Please fill in all required fields (Name, Code, Credits)");
        return;
      }

      const res = await axios.post("http://localhost:5000/subjects", subjectFormData);
      if (res.data.success) {
        success("Subject added successfully!");
        setShowAddSubjectForm(false);
        resetSubjectForm();
        fetchSubjects(); // Refresh the list
      } else {
        error("Failed to add subject: " + res.data.message);
      }
    } catch (error) {
      console.error("Error adding subject:", error);
      if (error.response?.status === 409) {
        warning("Subject code already exists.");
      } else {
        error("Server error. Please try again later.");
      }
    }
  };

  // Edit subject
  const handleEditSubject = (subject) => {
    setEditingSubject(subject);
    setSubjectFormData({
      name: subject.name || "",
      code: subject.code || "",
      credits: subject.credits || "",
      description: subject.description || ""
    });
    setShowEditSubjectForm(true);
  };

  // Update subject
  const handleUpdateSubject = async () => {
    try {
      if (!editingSubject) return;

      if (!subjectFormData.name || !subjectFormData.code || !subjectFormData.credits) {
        warning("Please fill in all required fields (Name, Code, Credits)");
        return;
      }

      const res = await axios.put(`http://localhost:5000/subjects/${editingSubject.id}`, subjectFormData);
      if (res.data.success) {
        success("Subject updated successfully!");
        setShowEditSubjectForm(false);
        setEditingSubject(null);
        resetSubjectForm();
        fetchSubjects(); // Refresh the list
      } else {
        error("Failed to update subject: " + res.data.message);
      }
    } catch (error) {
      console.error("Error updating subject:", error);
      if (error.response?.status === 409) {
        warning("Subject code already exists for another subject.");
      } else {
        error(`Server error: ${error.response?.data?.error || error.response?.data?.message || 'Please try again later.'}`);
      }
    }
  };

  // Delete subject
  const handleDeleteSubject = async (subjectId, subjectName) => {
    if (window.confirm(`Are you sure you want to delete subject "${subjectName}"? This action cannot be undone.`)) {
      try {
        const res = await axios.delete(`http://localhost:5000/subjects/${subjectId}`);
        if (res.data.success) {
          success("Subject deleted successfully!");
          fetchSubjects(); // Refresh the list
        } else {
          error("Failed to delete subject: " + res.data.message);
        }
      } catch (error) {
        console.error("Error deleting subject:", error);
        error(`Server error: ${error.response?.data?.error || error.response?.data?.message || 'Please try again later.'}`);
      }
    }
  };

  // ✅ GRADE MANAGEMENT FUNCTIONS

  // Fetch grades
  const fetchGrades = async () => {
    try {
      // Backend does not expose a plain GET /grades in some versions.
      // Try the standard endpoint first, fall back to the debug endpoint if not available.
      let res;
      try {
        res = await axios.get("http://localhost:5000/grades");
      } catch (err) {
        if (err.response && err.response.status === 404) {
          console.warn("GET /grades not found, falling back to /debug/grades");
          res = await axios.get("http://localhost:5000/debug/grades");
        } else {
          throw err;
        }
      }

      console.log("✅ Grades fetched:", res.data);
      const fetched = res.data || [];
      setGrades(fetched);

      // Populate the filtered view so grades are visible immediately in the Grades section
      setFilteredGrades(fetched);
      // Switch to 'view' so the grades table is shown by default when the user navigates to Grades
      setViewMode("view");
    } catch (error) {
      console.error("❌ Error fetching grades:", error);
      setGrades([]);
      setFilteredGrades([]);
    }
  };

  // Fetch grades when component mounts
  useEffect(() => {
    fetchGrades();
  }, []);

  // Handle grade form input changes
  const handleGradeFormChange = (e) => {
    const { name, value } = e.target;
    setGradeFormData(prev => ({ 
      ...prev,
      [name]: value
    }));
  };

  // Reset grade form data
  const resetGradeForm = () => {
    setGradeFormData({
      student_id: "",
      subject_id: "",
      grade: "",
      semester: "",
      academic_year: ""
    });
  };

  // Add new grade
  const handleAddGrade = async () => {
    try {
      if (!gradeFormData.student_id || !gradeFormData.subject_id || !gradeFormData.grade) {
        warning("Please fill in all required fields (Student, Subject, Grade)");
        return;
      }

      // Validate grade range
      const gradeValue = parseFloat(gradeFormData.grade);
      if (isNaN(gradeValue) || gradeValue < 0 || gradeValue > 100) {
        warning("Grade must be between 0 and 100");
        return;
      }

      // Prepare grade data - don't auto-fill semester/year if empty (let backend handle validation)
      const gradeData = {
        student_id: gradeFormData.student_id,
        subject_id: gradeFormData.subject_id,
        grade: gradeFormData.grade,
        semester: gradeFormData.semester || null,
        academic_year: gradeFormData.academic_year || null
      };

      // Validate that required fields are filled
      if (!gradeData.student_id || !gradeData.subject_id || !gradeData.grade) {
        warning("Please fill in all required fields (Student, Subject, Grade)");
        return;
      }

      const res = await axios.post("http://localhost:5000/grades", gradeData);
      if (res.data.success) {
        // Get student name for confirmation message
        const student = students.find(s => s.id == gradeFormData.student_id);
        const subject = subjects.find(s => s.id == gradeFormData.subject_id);
        const studentName = student ? `${student.first_name} ${student.last_name}` : "Student";
        const subjectName = subject ? `${subject.name} (${subject.code})` : "Subject";
        
        success(`Grade added successfully for ${studentName} in ${subjectName}! This grade will now be visible in the student's grade view.`);
        setShowAddGradeForm(false);
        resetGradeForm();
        fetchGrades(); // Refresh the admin grades list
      } else {
        error("Failed to add grade: " + res.data.message);
      }
    } catch (error) {
      console.error("Error adding grade:", error);
      if (error.response?.status === 409) {
        const errorMsg = error.response?.data?.message || "Grade already exists for this combination.";
        const existingId = error.response?.data?.existingGradeId;
        if (existingId) {
          if (window.confirm(`${errorMsg}\n\nWould you like to edit the existing grade instead?`)) {
            // Find and edit the existing grade
            fetchGrades().then(() => {
              const existingGrade = grades.find(g => g.id === existingId);
              if (existingGrade) {
                handleEditGrade(existingGrade);
              }
            });
          }
        } else {
          error(errorMsg);
        }
      } else if (error.response?.status === 400) {
        error("Invalid data: " + (error.response?.data?.message || "Please check all fields are correctly filled."));
      } else {
        error("Server error. Please try again later.");
      }
    }
  };

  // Edit grade
  const handleEditGrade = (grade) => {
    setEditingGrade(grade);
    setGradeFormData({
      student_id: grade.student_id || grade.student?.id || "",
      subject_id: grade.subject_id || grade.subject?.id || "",
      grade: grade.grade || "",
      semester: grade.semester || "",
      academic_year: grade.academic_year || ""
    });
    setShowEditGradeForm(true);
  };

  // Update grade
  const handleUpdateGrade = async () => {
    try {
      if (!editingGrade) return;

      if (!gradeFormData.student_id || !gradeFormData.subject_id || !gradeFormData.grade) {
        warning("Please fill in all required fields (Student, Subject, Grade)");
        return;
      }

      const res = await axios.put(`http://localhost:5000/grades/${editingGrade.id}`, gradeFormData);
      if (res.data.success) {
        success("Grade updated successfully!");
        setShowEditGradeForm(false);
        setEditingGrade(null);
        resetGradeForm();
        fetchGrades(); // Refresh the list
      } else {
        error("Failed to update grade: " + res.data.message);
      }
    } catch (error) {
      console.error("Error updating grade:", error);
      error("Server error. Please try again later.");
    }
  };

  // Delete grade
  const handleDeleteGrade = async (gradeId, studentName, subjectName) => {
    if (window.confirm(`Are you sure you want to delete grade for "${studentName}" in "${subjectName}"? This action cannot be undone.`)) {
      try {
        const res = await axios.delete(`http://localhost:5000/grades/${gradeId}`);
        if (res.data.success) {
          success("Grade deleted successfully!");
          fetchGrades(); // Refresh the list
        } else {
          error("Failed to delete grade: " + res.data.message);
        }
      } catch (error) {
        console.error("Error deleting grade:", error);
        error("Server error. Please try again later.");
      }
    }
  };

  // Handle student selection change
  const handleStudentSelectChange = (e) => {
    setSelectedStudent(e.target.value);
    filterGrades(e.target.value, selectedSubject);
  };

  // Handle subject selection change
  const handleSubjectSelectChange = (e) => {
    setSelectedSubject(e.target.value);
    filterGrades(selectedStudent, e.target.value);
  };

  // Filter grades based on selected student and subject
  const filterGrades = (studentId, subjectId) => {
    let filtered = grades;
    
    if (studentId) {
      filtered = filtered.filter(grade => 
        grade.student_id === parseInt(studentId) || 
        grade.student?.id === parseInt(studentId)
      );
    }
    
    if (subjectId) {
      filtered = filtered.filter(grade => 
        grade.subject_id === parseInt(subjectId) || 
        grade.subject?.id === parseInt(subjectId)
      );
    }
    
    setFilteredGrades(filtered);
    
    if (studentId && subjectId) {
      setViewMode("view");
    }
  };

  // Calculate grade analytics
  const calculateGradeAnalytics = () => {
    const totalGrades = grades.length;
    const avgGrade = grades.length > 0 
      ? (grades.reduce((sum, g) => sum + parseFloat(g.grade) || 0, 0) / grades.length).toFixed(2)
      : 0;
    const excellent = grades.filter(g => parseFloat(g.grade) >= 90).length;
    const good = grades.filter(g => parseFloat(g.grade) >= 80 && parseFloat(g.grade) < 90).length;
    const fair = grades.filter(g => parseFloat(g.grade) >= 70 && parseFloat(g.grade) < 80).length;
    const poor = grades.filter(g => parseFloat(g.grade) < 70).length;

    return {
      totalGrades,
      avgGrade,
      excellent,
      good,
      fair,
      poor
    };
  };

  // ✅ ANNOUNCEMENT MANAGEMENT FUNCTIONS

  // Handle announcement form input changes
  const handleAnnouncementFormChange = (e) => {
    const { name, value } = e.target;
    setAnnouncementFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Reset announcement form data
  const resetAnnouncementForm = () => {
    setAnnouncementFormData({
      title: "",
      content: "",
      priority: "medium"
    });
  };

  // Add new announcement
  const handleAddAnnouncement = async () => {
    try {
      // Validate required fields
      if (!announcementFormData.title || !announcementFormData.content) {
        warning("Please fill in all required fields (Title, Content)");
        return;
      }

      // Get admin ID from localStorage
      const currentUser = localStorage.getItem('currentUser');
      let authorId = 1; // Default fallback
      
      if (currentUser) {
        try {
          const user = JSON.parse(currentUser);
          if (user.id) {
            authorId = user.id;
          }
        } catch (parseError) {
          console.warn("Could not parse currentUser from localStorage, using default author_id");
        }
      }

      const announcementData = {
        ...announcementFormData,
        author_id: authorId
      };

      // Show loading state
      info("Adding announcement...");

      const res = await axios.post("http://localhost:5000/announcements", announcementData);
      
      if (res.data && res.data.success) {
        success("✅ Announcement added successfully!");
        setShowAddAnnouncementForm(false);
        resetAnnouncementForm();
        fetchAnnouncements(); // Refresh the list
      } else {
        const errorMsg = res.data?.message || "Failed to add announcement";
        error(`❌ ${errorMsg}`);
      }
    } catch (error) {
      console.error("Error adding announcement:", error);
      
      // Handle different error types
      let errorMessage = "Failed to add announcement. ";
      
      if (error.response) {
        // Server responded with error
        if (error.response.status === 400) {
          errorMessage += error.response.data?.message || "Invalid data provided.";
        } else if (error.response.status === 500) {
          errorMessage += "Server error. Please try again later.";
        } else {
          errorMessage += error.response.data?.message || error.response.data?.error || "Unknown error occurred.";
        }
      } else if (error.request) {
        // Request was made but no response received
        errorMessage += "Could not connect to server. Please check your internet connection.";
      } else {
        // Something else happened
        errorMessage += error.message || "Please try again.";
      }
      
      error(`❌ ${errorMessage}`);
    }
  };

  // Edit announcement
  const handleEditAnnouncement = (announcement) => {
    setEditingAnnouncement(announcement);
    setAnnouncementFormData({
      title: announcement.title || "",
      content: announcement.content || "",
      priority: announcement.priority || "medium"
    });
    setShowEditAnnouncementForm(true);
  };

  // Update announcement
  const handleUpdateAnnouncement = async () => {
    try {
      if (!editingAnnouncement) {
        error("❌ No announcement selected for editing.");
        return;
      }

      if (!announcementFormData.title || !announcementFormData.content) {
        warning("Please fill in all required fields (Title, Content)");
        return;
      }

      // Show loading state
      info("Updating announcement...");

      const res = await axios.put(`http://localhost:5000/announcements/${editingAnnouncement.id}`, announcementFormData);
      
      if (res.data && res.data.success) {
        success("✅ Announcement updated successfully!");
        setShowEditAnnouncementForm(false);
        setEditingAnnouncement(null);
        resetAnnouncementForm();
        fetchAnnouncements(); // Refresh the list
      } else {
        const errorMsg = res.data?.message || "Failed to update announcement";
        error(`❌ ${errorMsg}`);
      }
    } catch (error) {
      console.error("Error updating announcement:", error);
      
      // Handle different error types
      let errorMessage = "Failed to update announcement. ";
      
      if (error.response) {
        // Server responded with error
        if (error.response.status === 400) {
          errorMessage += error.response.data?.message || "Invalid data provided.";
        } else if (error.response.status === 404) {
          errorMessage += "Announcement not found.";
        } else if (error.response.status === 500) {
          errorMessage += "Server error. Please try again later.";
        } else {
          errorMessage += error.response.data?.message || error.response.data?.error || "Unknown error occurred.";
        }
      } else if (error.request) {
        // Request was made but no response received
        errorMessage += "Could not connect to server. Please check your internet connection.";
      } else {
        // Something else happened
        errorMessage += error.message || "Please try again.";
      }
      
      error(`❌ ${errorMessage}`);
    }
  };

  // Delete announcement
  const handleDeleteAnnouncement = async (announcementId, announcementTitle) => {
    if (window.confirm(`Are you sure you want to delete announcement "${announcementTitle}"? This action cannot be undone.`)) {
      try {
        const res = await axios.delete(`http://localhost:5000/announcements/${announcementId}`);
        if (res.data.success) {
          success("Announcement deleted successfully!");
          fetchAnnouncements(); // Refresh the list
        } else {
          error("Failed to delete announcement: " + res.data.message);
        }
      } catch (error) {
        console.error("Error deleting announcement:", error);
        error(`Server error: ${error.response?.data?.error || error.response?.data?.message || 'Please try again later.'}`);
      }
    }
  };

  return (
    <>
      <NotificationContainer notifications={notifications} onRemove={removeNotification} />
      <div className="admin-parent">
     
      <div className="admin-div1">
        <div className="sidebar-header">
          <h2>📋 Admin Panel</h2>
        </div>
        
        {/* Admin Profile Section */}
        <div className="admin-profile">
          <div className="profile-image-container">
            <div className="profile-image">
              {profileImage ? (
                <img src={profileImage} alt="Admin Profile" />
              ) : (
                <div className="default-avatar">
                  <span>👤</span>
                </div>
              )}
            </div>
            {isEditMode && (
              <label htmlFor="profile-upload" className="change-image-btn">
                📷 Change Photo
              </label>
            )}
            <input
              id="profile-upload"
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              style={{ display: 'none' }}
            />
          </div>
          <div className="profile-info">
            {isEditMode ? (
              <div className="edit-container">
                <input
                  type="text"
                  value={tempName}
                  onChange={handleNameChange}
                  onKeyDown={handleNameKeyPress}
                  className="name-input"
                  placeholder="Enter your name"
                  autoFocus
                />
                <div className="edit-buttons">
                  <button onClick={handleSaveChanges} className="save-btn">✓ Save</button>
                  <button onClick={handleCancelChanges} className="cancel-btn">✗ Cancel</button>
                </div>
              </div>
            ) : (
              <div className="display-container">
                <h3>{adminName || "No name set"}</h3>
                <p style={{color:"white"}}>Administrator</p> 
                <button onClick={handleEditToggle} className="edit-toggle-btn">
                  ✏️ Edit Profile
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      
      <div className="admin-div2">
        <nav className="navigation">
          <div className={`nav-item ${activeSection === "dashboard" ? "active" : ""}`} onClick={() => handleSectionChange("dashboard")}>
            <span style={{color:"white"}}>📊 Dashboard</span>
          </div>
          <div className={`nav-item ${activeSection === "students" ? "active" : ""}`} onClick={() => handleSectionChange("students")}>
            <span style={{color:"white"}}>👥 Students</span>
          </div>
          <div className={`nav-item ${activeSection === "subjects" ? "active" : ""}`} onClick={() => handleSectionChange("subjects")}>
            <span style={{color:"white"}}>📚 Subjects</span>
          </div>
          <div className={`nav-item ${activeSection === "grades" ? "active" : ""}`} onClick={() => handleSectionChange("grades")}>
            <span style={{color:"white"}}>📝 Grades</span>
          </div>
          <div className={`nav-item ${activeSection === "announcements" ? "active" : ""}`} onClick={() => handleSectionChange("announcements")}>
            <span style={{color:"white"}}>📢 Announcements</span>
          </div>
        </nav>
        
        <div className="sidebar-footer">
          <button onClick={handleLogout} className="logout-btn">
            🚪 Logout
          </button>
        </div>
        </div>

    
      <div className="admin-div3">
        <div className="indicator-card">
          <div className="indicator-icon">👥</div>
          <div className="indicator-content">
            <h3>Total Students</h3>
            <p className="indicator-number">{students.length}</p>
          </div>
        </div>

        <div className="indicator-card">
          <div className="indicator-icon">📚</div>
          <div className="indicator-content">
            <h3>Total Subjects</h3>
            <p className="indicator-number">{subjects.length}</p>
          </div>
        </div>

        <div className="indicator-card">
          <div className="indicator-icon">🔔</div>
          <div className="indicator-content">
            <h3>Notifications</h3>
            <p className="indicator-number">{announcements.length}</p>
          </div>
        </div>

        <div className="indicator-card">
          <div className="indicator-icon">📈</div>
          <div className="indicator-content">
            <h3>Recent Activities</h3>
            <p className="indicator-number">{recentActivities.length}</p>
          </div>
        </div>
      </div>

      {/* Action Buttons - Row 3 */}
     <div className="admin-div4">
        {activeSection === "dashboard" && (
          <>
            
            <button className="action-btn secondary">🔄 Refresh Data</button>
          </>
        )}
        {activeSection === "students" && (
          <>
            <button 
              className="action-btn primary" 
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setShowAddForm(true);
              }}
            >
              ➕ Add Student
            </button>
            <button className="action-btn secondary" onClick={() => setSearchTerm("")}>🔍 Clear Search</button>
           
          </>
        )}
        {activeSection === "subjects" && (
          <>
          </>
        )}
        {activeSection === "grades" && (
          <>
            
        
            <button 
              className="action-btn secondary"
              onClick={() => {
                if (selectedStudent && selectedSubject && filteredGrades.length > 0) {
                  handleEditGrade(filteredGrades[0]);
                } else {
                  warning("Please select a student and subject first to edit grades.");
                }
              }}
            >
              ✏️ Edit Grades
            </button>
            <button 
              className="action-btn secondary"
              onClick={() => {
                setViewMode("view");
                if (selectedStudent && selectedSubject) {
                  filterGrades(selectedStudent, selectedSubject);
                } else {
                  setFilteredGrades(grades);
                }
              }}
            >
              👀 View Grades
            </button>
            <button 
              className="action-btn secondary"
              onClick={() => setViewMode("analytics")}
            >
              📊 Grade Analytics
            </button>
          </>
        )}
        {activeSection === "announcements" && (
          <>
            <button className="action-btn primary">📢 Post Announcement</button>
           
          </>
        )}
      </div>

      {/* Main Content Area - Bottom section spanning rows 4-5 */}
      <div className="admin-div5">
        {/* Dashboard Section */}
        {activeSection === "dashboard" && (
          <>
            <div className="content">
              <h3>📊 Dashboard Overview</h3>
            </div>
            <div className="admin-dashboard-grid">
              <div className="dashboard-card">
                <h4>📈 Quick Stats</h4>
                <p>Total Students: {students.length}</p>
                <p>Total Subjects: {subjects.length}</p>
                <p>Active Announcements: {announcements.length}</p>
              </div>
             
             
              <div className="dashboard-card">
                <h4>📊 System Status</h4>
                <p>✅ Database Connected</p>
                <p>✅ Server Running</p>
                <p>✅ All Systems Operational</p>
              </div>
            </div>
          </>
        )}

        {/* Students Section */}
        {activeSection === "students" && (
          <>
            <div className="content-header">
              <h3>👥 Student Management</h3>
              <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                {loading && <span className="loading-indicator">Loading...</span>}
                <button 
                  className="action-btn primary" 
                  onClick={() => setShowBulkAssignModal(true)}
                  title="Assign Subjects to Multiple Students"
                >
                  📚 Assign Subjects
                </button>
              </div>
            </div>
            
            {/* Search and Filter Controls */}
            <div className="search-controls">
              <div className="search-input-group">
                <input
                  type="text"
                  placeholder="Search by name, email, or student ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
                <span className="search-icon">🔍</span>
              </div>
              <select
                value={filterCourse}
                onChange={(e) => setFilterCourse(e.target.value)}
                className="filter-select"
              >
                <option value="All">All Courses</option>
                {getUniqueCourses().map(course => (
                  <option key={course} value={course}>{course}</option>
                ))}
              </select>
            </div>
            
            {loading ? (
              <p className="loading-text">Loading students...</p>
            ) : getFilteredStudents().length === 0 ? (
              <p className="no-data">
                {searchTerm || filterCourse !== "All" 
                  ? "No students found matching your criteria." 
                  : "No students found."}
              </p>
            ) : (
              <div className="table-container">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Full Name</th>
                      <th>Email</th>
                      <th>Student ID</th>
                      <th>Phone</th>
                      <th>Course</th>
                      <th>Year Level</th>
                      <th>Semester</th>
                      <th>City</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getFilteredStudents().map((student) => (
                      <tr key={student.id}>
                        <td>{`${student.first_name} ${student.middle_name || ""} ${student.last_name}`}</td>
                        <td>{student.email}</td>
                        <td>{student.student_id}</td>
                        <td>{student.phone}</td>
                        <td>{student.course}</td>
                        <td>{student.year || "N/A"}</td>
                        <td>{student.semester}</td>
                        <td>{student.city}</td>
                        <td>
                          <button 
                            className="action-btn-small" 
                            onClick={() => handleAssignSubjects(student)}
                            title="Assign Subjects"
                            style={{
                              backgroundColor: "#17a2b8",
                              color: "white",
                              padding: "0.25rem 0.5rem",
                              border: "none",
                              borderRadius: "4px",
                              cursor: "pointer",
                              fontSize: "0.875rem",
                              marginRight: "0.25rem"
                            }}
                          >
                            📚
                          </button>
                          <button 
                            className="action-btn-small edit-btn" 
                            onClick={() => handleEditStudent(student)}
                            title="Edit Student"
                          >
                            ✏️
                          </button>
                          <button 
                            className="action-btn-small delete-btn" 
                            onClick={() => handleDeleteStudent(student.id, `${student.first_name} ${student.last_name}`)}
                            title="Delete Student"
                          >
                            🗑️
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* Subjects Section */}
        {activeSection === "subjects" && (
          <>
            <div className="content-header">
              <h3>📚 Subject/Course Management</h3>
              <button className="action-btn primary" onClick={() => setShowAddSubjectForm(true)}>
                ➕ Add Subject
              </button>
            </div>
            <div className="table-container">
              <table className="student-table subjects-table">
                <thead>
                  <tr>
                    <th style={{ width: "26%" }}>Subject Name</th>
                    <th style={{ width: "16%" }}>Code</th>
                    <th style={{ width: "12%" }}>Credits</th>
                    <th style={{ width: "26%" }}>Description</th>
                    <th style={{ width: "10%" }}>Enrolled Students</th>
                    <th style={{ width: "10%" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {subjects.map((subject) => {
                    const enrolledStudents = enrolledStudentsBySubject[subject.id] || [];
                    console.log("🔍 Subject data:", subject.id, {
                      name: subject.name,
                      code: subject.code,
                      credits: subject.credits,
                      description: subject.description
                    });
                    return (
                      <tr key={subject.id}>
                        <td>{subject.name || "N/A"}</td>
                        <td>{subject.code || "N/A"}</td>
                        <td>{subject.credits || "N/A"}</td>
                        <td>{subject.description || "N/A"}</td>
                        <td>
                          <button
                            className="action-btn-small"
                            onClick={() => {
                              if (selectedSubjectForStudents === subject.id) {
                                setSelectedSubjectForStudents("");
                              } else {
                                setSelectedSubjectForStudents(subject.id);
                                // Always fetch to ensure fresh data
                                fetchEnrolledStudents(subject.id);
                              }
                            }}
                            style={{
                              backgroundColor: selectedSubjectForStudents === subject.id ? "#17a2b8" : "#6c757d",
                              color: "white",
                              padding: "0.25rem 0.5rem",
                              border: "none",
                              borderRadius: "4px",
                              cursor: "pointer",
                              fontSize: "0.875rem"
                            }}
                          >
                            {enrolledStudents.length} Student{enrolledStudents.length !== 1 ? 's' : ''}
                          </button>
                        </td>
                        <td>
                          <button 
                            className="action-btn-small edit-btn" 
                            onClick={() => handleEditSubject(subject)}
                            title="Edit Subject"
                          >
                            ✏️
                          </button>
                          <button 
                            className="action-btn-small delete-btn" 
                            onClick={() => handleDeleteSubject(subject.id, subject.name)}
                            title="Delete Subject"
                          >
                            🗑️
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Show enrolled students when a subject is selected */}
            {selectedSubjectForStudents && enrolledStudentsBySubject[selectedSubjectForStudents] !== undefined && (
              <div style={{ marginTop: "2rem", padding: "1.5rem", backgroundColor: "rgba(255, 255, 255, 0.1)", borderRadius: "12px", backdropFilter: "blur(10px)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                  <h4 style={{ color: "#fff" }}>
                    Students Enrolled in {subjects.find(s => s.id === parseInt(selectedSubjectForStudents))?.name || "Subject"}
                  </h4>
                  <button
                    onClick={() => setSelectedSubjectForStudents("")}
                    style={{
                      padding: "0.5rem 1rem",
                      backgroundColor: "#6c757d",
                      color: "white",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer"
                    }}
                  >
                    Close
                  </button>
                </div>
                {enrolledStudentsBySubject[selectedSubjectForStudents].length > 0 ? (
                  <div className="table-container">
                    <table className="student-table">
                      <thead>
                        <tr>
                          <th>Student Name</th>
                          <th>Student ID</th>
                          <th>Email</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {enrolledStudentsBySubject[selectedSubjectForStudents].map((enrollment) => (
                          <tr key={enrollment.id}>
                            <td>{`${enrollment.first_name} ${enrollment.last_name}`}</td>
                            <td>{enrollment.student_id || enrollment.user_id}</td>
                            <td>{enrollment.email}</td>
                            <td>
                              <button
                                className="action-btn-small"
                                onClick={() => handleAddGradeForEnrolledStudent(enrollment.user_id || enrollment.student_id, selectedSubjectForStudents)}
                                style={{
                                  backgroundColor: "#28a745",
                                  color: "white",
                                  padding: "0.25rem 0.75rem",
                                  border: "none",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  fontSize: "0.875rem",
                                  marginRight: "0.5rem"
                                }}
                                title="Add/Edit Grade"
                              >
                                📝 Grade
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ color: "#ccc", padding: "1rem" }}>No students enrolled in this subject yet.</p>
                )}
              </div>
            )}
          </>
        )}

        {/* Grades Section */}
        {activeSection === "grades" && (
          <>
            <div className="content-header">
              <h3>📝 Grades Management</h3>
              <button className="action-btn primary" onClick={() => {resetGradeForm(); setShowAddGradeForm(true);}}>
                ➕ Add Grade
              </button>
            </div>
            <div className="grades-section">
              <div className="grades-controls">
                <select 
                  className="grade-select"
                  value={selectedStudent}
                  onChange={handleStudentSelectChange}
                >
                  <option value="">Select Student</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {`${student.first_name} ${student.last_name} (${student.student_id || student.id})`}
                    </option>
                  ))}
                </select>
                <select 
                  className="grade-select"
                  value={selectedSubject}
                  onChange={handleSubjectSelectChange}
                >
                  <option value="">Select Subject</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name} ({subject.code})
                    </option>
                  ))}
                </select>
              </div>

              {/* View Grades Mode */}
              {viewMode === "view" && (
                <div className="grades-table">
                  {filteredGrades.length === 0 ? (
                    <p>No grades found. {selectedStudent && selectedSubject ? "This student hasn't been graded for this subject yet." : "Select a student and subject to view grades."}</p>
                  ) : (
                    <div className="table-container">
                      <table className="grades-table-inner">
                        <thead>
                          <tr>
                            <th>Student Name</th>
                            <th>Subject</th>
                            <th>Grade</th>
                            <th>Semester</th>
                            <th>Academic Year</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredGrades.map((grade) => {
                            const student = students.find(s => s.id === grade.student_id || s.id === grade.student?.id);
                            const subject = subjects.find(s => s.id === grade.subject_id || s.id === grade.subject?.id);
                            return (
                              <tr key={grade.id}>
                                <td>{student ? `${student.first_name} ${student.last_name}` : "N/A"}</td>
                                <td>{subject ? subject.name : "N/A"}</td>
                                <td>
                                  <span className={`grade-badge ${
                                    parseFloat(grade.grade) >= 90 ? "excellent" :
                                    parseFloat(grade.grade) >= 80 ? "good" :
                                    parseFloat(grade.grade) >= 70 ? "fair" : "poor"
                                  }`}>
                                    {grade.grade}
                                  </span>
                                </td>
                                <td>{grade.semester || "N/A"}</td>
                                <td>{grade.academic_year || "N/A"}</td>
                                <td>
                                  <button 
                                    className="action-btn-small edit-btn" 
                                    onClick={() => handleEditGrade(grade)}
                                    title="Edit Grade"
                                  >
                                    ✏️
                                  </button>
                                  <button 
                                    className="action-btn-small delete-btn" 
                                    onClick={() => handleDeleteGrade(
                                      grade.id,
                                      student ? `${student.first_name} ${student.last_name}` : "Student",
                                      subject ? subject.name : "Subject"
                                    )}
                                    title="Delete Grade"
                                  >
                                    🗑️
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Grade Analytics Mode */}
              {viewMode === "analytics" && (
                <div className="grade-analytics">
                  {(() => {
                    const analytics = calculateGradeAnalytics();
                    return (
                      <div className="analytics-grid">
                        <div className="analytics-card">
                          <div className="analytics-icon">📊</div>
                          <div className="analytics-content">
                            <h4>Total Grades</h4>
                            <p className="analytics-number">{analytics.totalGrades}</p>
                          </div>
                        </div>
                        <div className="analytics-card">
                          <div className="analytics-icon">📈</div>
                          <div className="analytics-content">
                            <h4>Average Grade</h4>
                            <p className="analytics-number">{analytics.avgGrade}</p>
                          </div>
                        </div>
                        <div className="analytics-card excellent">
                          <div className="analytics-icon">⭐</div>
                          <div className="analytics-content">
                            <h4>Excellent (90+)</h4>
                            <p className="analytics-number">{analytics.excellent}</p>
                          </div>
                        </div>
                        <div className="analytics-card good">
                          <div className="analytics-icon">✅</div>
                          <div className="analytics-content">
                            <h4>Good (80-89)</h4>
                            <p className="analytics-number">{analytics.good}</p>
                          </div>
                        </div>
                        <div className="analytics-card fair">
                          <div className="analytics-icon">⚠️</div>
                          <div className="analytics-content">
                            <h4>Fair (70-79)</h4>
                            <p className="analytics-number">{analytics.fair}</p>
                          </div>
                        </div>
                        <div className="analytics-card poor">
                          <div className="analytics-icon">📉</div>
                          <div className="analytics-content">
                            <h4>Needs Improvement (&lt;70)</h4>
                            <p className="analytics-number">{analytics.poor}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Default Select Mode */}
              {viewMode === "select" && (
                <div className="grades-table">
                  <p>Select a student and subject to view/edit grades, or click "View Grades" to see all grades.</p>
                </div>
              )}
            </div>
          </>
        )}

        {/* Announcements Section */}
        {activeSection === "announcements" && (
          <>
            <div className="content-header">
              <h3>📢 Announcements & Notifications</h3>
              <button className="action-btn primary" onClick={() => setShowAddAnnouncementForm(true)}>
                ➕ Add Announcement
              </button>
            </div>
            <div className="announcements-list">
              {announcements.map((announcement) => (
                <div key={announcement.id} className="announcement-card">
                  <h4>{announcement.title}</h4>
                  <p>{announcement.content}</p>
                  <small>Posted: {announcement.created_at ? new Date(announcement.created_at).toLocaleDateString() : announcement.date}</small>
                  <div className="announcement-actions">
                    <button 
                      className="action-btn-small edit-btn"
                      onClick={() => handleEditAnnouncement(announcement)}
                      title="Edit Announcement"
                      
                    >
                      ✏️ Edit
                    </button>
                    <button 
                      className="action-btn-small delete-btn"
                      onClick={() => handleDeleteAnnouncement(announcement.id, announcement.title)}
                      title="Delete Announcement"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        </div>

      {/* Add Student Modal */}
      {showAddForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>➕ Add New Student</h3>
              <button className="close-btn" onClick={() => {setShowAddForm(false); resetForm();}}>✗</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>First Name *</label>
                  <input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Middle Name</label>
                  <input
                    type="text"
                    name="middle_name"
                    value={formData.middle_name}
                    onChange={handleFormChange}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label>Last Name *</label>
                  <input
                    type="text"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Email *</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Password *</label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Student ID *</label>
                  <input
                    type="text"
                    name="student_id"
                    value={formData.student_id}
                    onChange={handleFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleFormChange}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label>Course</label>
                  <input
                    type="text"
                    name="course"
                    value={formData.course}
                    onChange={handleFormChange}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label>Year Level</label>
                  <select
                    name="year"
                    value={formData.year}
                    onChange={handleFormChange}
                    className="form-input"
                  >
                    <option value="">Select Year</option>
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Semester</label>
                  <select
                    name="semester"
                    value={formData.semester}
                    onChange={handleFormChange}
                    className="form-input"
                  >
                    <option value="">Select Semester</option>
                    <option value="1st Semester">1st Semester</option>
                    <option value="2nd Semester">2nd Semester</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>City</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleFormChange}
                    className="form-input"
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => {setShowAddForm(false); resetForm();}}>
                Cancel
              </button>
              <button className="btn-save" onClick={handleAddStudent}>
                Add Student
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {showEditForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>✏️ Edit Student</h3>
              <button className="close-btn" onClick={() => {setShowEditForm(false); setEditingStudent(null); resetForm();}}>✗</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>First Name *</label>
                  <input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Middle Name</label>
                  <input
                    type="text"
                    name="middle_name"
                    value={formData.middle_name}
                    onChange={handleFormChange}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label>Last Name *</label>
                  <input
                    type="text"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Email *</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>New Password (leave blank to keep current)</label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleFormChange}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label>Student ID *</label>
                  <input
                    type="text"
                    name="student_id"
                    value={formData.student_id}
                    onChange={handleFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleFormChange}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label>Course</label>
                  <input
                    type="text"
                    name="course"
                    value={formData.course}
                    onChange={handleFormChange}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label>Year Level</label>
                  <select
                    name="year"
                    value={formData.year}
                    onChange={handleFormChange}
                    className="form-input"
                  >
                    <option value="">Select Year</option>
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Semester</label>
                  <select
                    name="semester"
                    value={formData.semester}
                    onChange={handleFormChange}
                    className="form-input"
                  >
                    <option value="">Select Semester</option>
                    <option value="1st Semester">1st Semester</option>
                    <option value="2nd Semester">2nd Semester</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>City</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleFormChange}
                    className="form-input"
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => {setShowEditForm(false); setEditingStudent(null); resetForm();}}>
                Cancel
              </button>
              <button className="btn-save" onClick={handleUpdateStudent}>
                Update Student
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Subject Modal */}
      {showAddSubjectForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>➕ Add New Subject</h3>
              <button className="close-btn" onClick={() => {setShowAddSubjectForm(false); resetSubjectForm();}}>✗</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>Subject Name</label>
                  <input
                    type="text"
                    name="name"
                    value={subjectFormData.name}
                    onChange={handleSubjectFormChange}
                    className="form-input"  
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Subject Code *</label>
                  <input
                    type="text"
                    name="code"
                    value={subjectFormData.code}
                    onChange={handleSubjectFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Credits *</label>
                  <input
                    type="number"
                    name="credits"
                    value={subjectFormData.credits}
                    onChange={handleSubjectFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    name="description"
                    value={subjectFormData.description}
                    onChange={handleSubjectFormChange}
                    className="form-input"
                    rows="3"
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => {setShowAddSubjectForm(false); resetSubjectForm();}}>
                Cancel
              </button>
              <button className="btn-save" onClick={handleAddSubject}>
                Add Subject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Subject Modal */}
      {showEditSubjectForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>✏️ Edit Subject</h3>
              <button className="close-btn" onClick={() => {setShowEditSubjectForm(false); setEditingSubject(null); resetSubjectForm();}}>✗</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>Subject Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={subjectFormData.name}
                    onChange={handleSubjectFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Subject Code *</label>
                  <input
                    type="text"
                    name="code"
                    value={subjectFormData.code}
                    onChange={handleSubjectFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Credits *</label>
                  <input
                    type="number"
                    name="credits"
                    value={subjectFormData.credits}
                    onChange={handleSubjectFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    name="description"
                    value={subjectFormData.description}
                    onChange={handleSubjectFormChange}
                    className="form-input"
                    rows="3"
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => {setShowEditSubjectForm(false); setEditingSubject(null); resetSubjectForm();}}>
                Cancel
              </button>
              <button className="btn-save" onClick={handleUpdateSubject}>
                Update Subject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Announcement Modal */}
      {showAddAnnouncementForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>➕ Add New Announcement</h3>
              <button className="close-btn" onClick={() => {setShowAddAnnouncementForm(false); resetAnnouncementForm();}}>✗</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>Title *</label>
                  <input
                    type="text"
                    name="title"
                    value={announcementFormData.title}
                    onChange={handleAnnouncementFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select
                    name="priority"
                    value={announcementFormData.priority}
                    onChange={handleAnnouncementFormChange}
                    className="form-input"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Content *</label>
                  <textarea
                    name="content"
                    value={announcementFormData.content}
                    onChange={handleAnnouncementFormChange}
                    className="form-input"
                    rows="5"
                    required
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => {setShowAddAnnouncementForm(false); resetAnnouncementForm();}}>
                Cancel
              </button>
              <button className="btn-save" onClick={handleAddAnnouncement}>
                Add Announcement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Announcement Modal */}
      {showEditAnnouncementForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>✏️ Edit Announcement</h3>
              <button className="close-btn" onClick={() => {setShowEditAnnouncementForm(false); setEditingAnnouncement(null); resetAnnouncementForm();}}>✗</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>Title *</label>
                  <input
                    type="text"
                    name="title"
                    value={announcementFormData.title}
                    onChange={handleAnnouncementFormChange}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select
                    name="priority"
                    value={announcementFormData.priority}
                    onChange={handleAnnouncementFormChange}
                    className="form-input"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Content *</label>
                  <textarea
                    name="content"
                    value={announcementFormData.content}
                    onChange={handleAnnouncementFormChange}
                    className="form-input"
                    rows="5"
                    required
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => {setShowEditAnnouncementForm(false); setEditingAnnouncement(null); resetAnnouncementForm();}}>
                Cancel
              </button>
              <button className="btn-save" onClick={handleUpdateAnnouncement}>
                Update Announcement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Assign Subjects Modal */}
      {showBulkAssignModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "1000px" }}>
            <div className="modal-header">
              <h3>📚 Bulk Assign Subjects to Students</h3>
              <button className="close-btn" onClick={() => {setShowBulkAssignModal(false); setSelectedStudentsForBulk([]); setSelectedSubjectsForBulk([]); setIsBulkAssigning(false);}}>✗</button>
            </div>
            <div className="modal-body">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem", marginBottom: "1rem" }}>
                {/* Students Selection */}
                <div>
                  <h4 style={{ marginBottom: "1rem", color: "#fff" }}>👥 Select Students ({selectedStudentsForBulk.length} selected)</h4>
                  <div className="table-container" style={{ maxHeight: "400px", overflowY: "auto" }}>
                    <table className="student-table">
                      <thead>
                        <tr>
                          <th style={{ width: "50px" }}>
                            <input
                              type="checkbox"
                              checked={selectedStudentsForBulk.length === students.length && students.length > 0}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedStudentsForBulk(students.map(s => s.id));
                                } else {
                                  setSelectedStudentsForBulk([]);
                                }
                              }}
                              style={{ cursor: "pointer" }}
                            />
                          </th>
                          <th>Student Name</th>
                          <th>Student ID</th>
                          <th>Course</th>
                        </tr>
                      </thead>
                      <tbody>
                        {students.map((student) => (
                          <tr key={student.id}>
                            <td>
                              <input
                                type="checkbox"
                                checked={selectedStudentsForBulk.includes(student.id)}
                                onChange={() => toggleStudentForBulk(student.id)}
                                style={{ cursor: "pointer" }}
                              />
                            </td>
                            <td>{`${student.first_name} ${student.last_name}`}</td>
                            <td>{student.student_id}</td>
                            <td>{student.course}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Subjects Selection */}
                <div>
                  <h4 style={{ marginBottom: "1rem", color: "#fff" }}>📚 Select Subjects ({selectedSubjectsForBulk.length} selected)</h4>
                  <div className="table-container" style={{ maxHeight: "400px", overflowY: "auto" }}>
                    <table className="student-table">
                      <thead>
                        <tr>
                          <th style={{ width: "50px" }}>
                            <input
                              type="checkbox"
                              checked={selectedSubjectsForBulk.length === subjects.length && subjects.length > 0}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedSubjectsForBulk(subjects.map(s => s.id));
                                } else {
                                  setSelectedSubjectsForBulk([]);
                                }
                              }}
                              style={{ cursor: "pointer" }}
                            />
                          </th>
                          <th>Subject Code</th>
                          <th>Subject Name</th>
                          <th>Credits</th>
                        </tr>
                      </thead>
                      <tbody>
                        {subjects.map((subject) => (
                          <tr key={subject.id}>
                            <td>
                              <input
                                type="checkbox"
                                checked={selectedSubjectsForBulk.includes(subject.id)}
                                onChange={() => toggleSubjectForBulk(subject.id)}
                                style={{ cursor: "pointer" }}
                              />
                            </td>
                            <td>{subject.code}</td>
                            <td>{subject.name}</td>
                            <td>{subject.credits}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {selectedStudentsForBulk.length > 0 && selectedSubjectsForBulk.length > 0 && (
                <div style={{ 
                  padding: "1rem", 
                  backgroundColor: "rgba(40, 167, 69, 0.2)", 
                  borderRadius: "8px",
                  border: "1px solid rgba(40, 167, 69, 0.5)",
                  marginTop: "1rem"
                }}>
                  <p style={{ color: "#fff", margin: 0 }}>
                    💡 Ready to assign <strong>{selectedSubjectsForBulk.length} subject(s)</strong> to <strong>{selectedStudentsForBulk.length} student(s)</strong>.
                    This will create <strong>{selectedStudentsForBulk.length * selectedSubjectsForBulk.length} enrollment(s)</strong>.
                  </p>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => {setShowBulkAssignModal(false); setSelectedStudentsForBulk([]); setSelectedSubjectsForBulk([]); setIsBulkAssigning(false);}}>
                Cancel
              </button>
              <button 
                className="btn-save" 
                onClick={handleBulkAssignSubjects}
                disabled={selectedStudentsForBulk.length === 0 || selectedSubjectsForBulk.length === 0 || isBulkAssigning}
              >
                {isBulkAssigning ? "Assigning..." : "Assign Subjects"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Subjects Modal */}
      {showAssignSubjectModal && selectedStudentForSubjects && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "900px" }}>
            <div className="modal-header">
              <h3>📚 Assign Subjects to {selectedStudentForSubjects.first_name} {selectedStudentForSubjects.last_name}</h3>
              <button className="close-btn" onClick={() => {setShowAssignSubjectModal(false); setSelectedStudentForSubjects(null);}}>✗</button>
            </div>
            <div className="modal-body">
              {/* Assigned Subjects */}
              <div style={{ marginBottom: "2rem" }}>
                <h4 style={{ marginBottom: "1rem", color: "#fff" }}>✅ Assigned Subjects</h4>
                {studentEnrolledSubjects.length > 0 ? (
                  <div className="table-container" style={{ maxHeight: "300px", overflowY: "auto" }}>
                    <table className="student-table">
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Subject Name</th>
                          <th>Credits</th>
                          <th>Description</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {studentEnrolledSubjects.map((enrollment) => (
                          <tr key={enrollment.id}>
                            <td>{enrollment.subject_code}</td>
                            <td>{enrollment.subject_name}</td>
                            <td>{enrollment.credits}</td>
                            <td>{enrollment.description || "N/A"}</td>
                            <td>
                              <button
                                className="action-btn-small"
                                onClick={() => handleUnassignSubjectFromStudent(enrollment.subject_id)}
                                style={{
                                  backgroundColor: "#dc3545",
                                  color: "white",
                                  padding: "0.25rem 0.75rem",
                                  border: "none",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  fontSize: "0.875rem"
                                }}
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ color: "#ccc", padding: "1rem" }}>No subjects assigned yet.</p>
                )}
              </div>

              {/* Available Subjects */}
              <div>
                <h4 style={{ marginBottom: "1rem", color: "#fff" }}>➕ Available Subjects</h4>
                {studentAvailableSubjects.length > 0 ? (
                  <div className="table-container" style={{ maxHeight: "300px", overflowY: "auto" }}>
                    <table className="student-table">
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Subject Name</th>
                          <th>Credits</th>
                          <th>Description</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {studentAvailableSubjects.map((subject) => (
                          <tr key={subject.id}>
                            <td>{subject.code}</td>
                            <td>{subject.name}</td>
                            <td>{subject.credits}</td>
                            <td>{subject.description || "N/A"}</td>
                            <td>
                              <button
                                className="action-btn-small"
                                onClick={() => handleAssignSubjectToStudent(subject.id)}
                                style={{
                                  backgroundColor: "#28a745",
                                  color: "white",
                                  padding: "0.25rem 0.75rem",
                                  border: "none",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  fontSize: "0.875rem"
                                }}
                              >
                                Assign
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ color: "#ccc", padding: "1rem" }}>No available subjects to assign.</p>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => {setShowAssignSubjectModal(false); setSelectedStudentForSubjects(null);}}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Grade Modal */}
      {showAddGradeForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>
                📝 Add New Grade
                {gradeFormData.student_id && (
                  <span style={{ fontSize: "0.9rem", fontWeight: "normal", marginLeft: "1rem", opacity: 0.9 }}>
                    for {students.find(s => s.id == gradeFormData.student_id)?.first_name} {students.find(s => s.id == gradeFormData.student_id)?.last_name}
                  </span>
                )}
              </h3>
              <button className="close-btn" onClick={() => {setShowAddGradeForm(false); resetGradeForm();}}>✗</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>Student *</label>
                  <select
                    name="student_id"
                    value={gradeFormData.student_id}
                    onChange={handleGradeFormChange}
                    className="form-input"
                    required
                    disabled={!!gradeFormData.student_id}
                    style={gradeFormData.student_id ? { backgroundColor: "rgba(255, 255, 255, 0.1)", cursor: "not-allowed" } : {}}
                  >
                    <option value="">Select Student</option>
                    {students.map((student) => (
                      <option key={student.id} value={student.id}>
                        {`${student.first_name} ${student.last_name} (${student.student_id || student.id})`}
                      </option>
                    ))}
                  </select>
                  {gradeFormData.student_id && (
                    <small style={{ color: "#aaa", fontSize: "0.85rem", marginTop: "0.25rem", display: "block" }}>
                      Student is pre-selected. To change, cancel and select a different student.
                    </small>
                  )}
                </div>
                <div className="form-group">
                  <label>Subject *</label>
                  <select
                    name="subject_id"
                    value={gradeFormData.subject_id}
                    onChange={handleGradeFormChange}
                    className="form-input"
                    required
                    disabled={!!gradeFormData.subject_id}
                    style={gradeFormData.subject_id ? { backgroundColor: "rgba(255, 255, 255, 0.1)", cursor: "not-allowed" } : {}}
                  >
                    <option value="">Select Subject</option>
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name} ({subject.code})
                      </option>
                    ))}
                  </select>
                  {gradeFormData.subject_id && (
                    <small style={{ color: "#aaa", fontSize: "0.85rem", marginTop: "0.25rem", display: "block" }}>
                      Subject is pre-selected. To change, cancel and select a different subject.
                    </small>
                  )}
                  {gradeFormData.student_id && !gradeFormData.subject_id && (
                    <small style={{ color: "#ffc107", fontSize: "0.85rem", marginTop: "0.25rem", display: "block" }}>
                      💡 Tip: Only assign grades for subjects this student is enrolled in.
                    </small>
                  )}
                </div>
                <div className="form-group">
                  <label>Grade *</label>
                  <input
                    type="number"
                    name="grade"
                    value={gradeFormData.grade}
                    onChange={handleGradeFormChange}
                    className="form-input"
                    min="0"
                    max="100"
                    step="0.01"
                    placeholder="Enter grade (0-100)"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Semester</label>
                  <select
                    name="semester"
                    value={gradeFormData.semester}
                    onChange={handleGradeFormChange}
                    className="form-input"
                  >
                    <option value="">Select Semester</option>
                    <option value="1st Semester">1st Semester</option>
                    <option value="2nd Semester">2nd Semester</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Academic Year</label>
                  <input
                    type="text"
                    name="academic_year"
                    value={gradeFormData.academic_year}
                    onChange={handleGradeFormChange}
                    className="form-input"
                    placeholder="e.g., 2024-2025"
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => {setShowAddGradeForm(false); resetGradeForm();}}>
                Cancel
              </button>
              <button className="btn-save" onClick={handleAddGrade}>
                Add Grade
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Grade Modal */}
      {showEditGradeForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>✏️ Edit Grade</h3>
              <button className="close-btn" onClick={() => {setShowEditGradeForm(false); setEditingGrade(null); resetGradeForm();}}>✗</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label>Student *</label>
                  <select
                    name="student_id"
                    value={gradeFormData.student_id}
                    onChange={handleGradeFormChange}
                    className="form-input"
                    required
                  >
                    <option value="">Select Student</option>
                    {students.map((student) => (
                      <option key={student.id} value={student.id}>
                        {`${student.first_name} ${student.last_name} (${student.student_id || student.id})`}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Subject *</label>
                  <select
                    name="subject_id"
                    value={gradeFormData.subject_id}
                    onChange={handleGradeFormChange}
                    className="form-input"
                    required
                  >
                    <option value="">Select Subject</option>
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name} ({subject.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Grade *</label>
                  <input
                    type="number"
                    name="grade"
                    value={gradeFormData.grade}
                    onChange={handleGradeFormChange}
                    className="form-input"
                    min="0"
                    max="100"
                    step="0.01"
                    placeholder="Enter grade (0-100)"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Semester</label>
                  <select
                    name="semester"
                    value={gradeFormData.semester}
                    onChange={handleGradeFormChange}
                    className="form-input"
                  >
                    <option value="">Select Semester</option>
                    <option value="1st Semester">1st Semester</option>
                    <option value="2nd Semester">2nd Semester</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Academic Year</label>
                  <input
                    type="text"
                    name="academic_year"
                    value={gradeFormData.academic_year}
                    onChange={handleGradeFormChange}
                    className="form-input"
                    placeholder="e.g., 2024-2025"
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => {setShowEditGradeForm(false); setEditingGrade(null); resetGradeForm();}}>
                Cancel
              </button>
              <button className="btn-save" onClick={handleUpdateGrade}>
                Update Grade
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
};

export default Admin;
