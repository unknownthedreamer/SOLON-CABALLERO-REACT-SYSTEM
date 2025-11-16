  import express from "express";
  import cors from "cors";
  import mysql from "mysql2";
  import bodyParser from "body-parser";

  const app = express();

  // ✅ Middleware setup
  app.use(cors());
  app.use(bodyParser.json());

  // ✅ MySQL Connection Pool (more stable than single connection)
  const db = mysql.createPool({
    host: "127.0.0.1",
    user: "root",
    password: "",
    database: "react_db",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  // ✅ Test connection
  db.getConnection((err, connection) => {
    if (err) {
      console.error("❌ MySQL connection failed:", err);
      process.exit(1);
    }
    console.log("✅ Connected to MySQL database!");
    connection.release();
  });

  // ✅ Ensure `users` table exists
  const createUsersTable = `
  CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(100),
    middle_name VARCHAR(100),
    last_name VARCHAR(100),
    email VARCHAR(255) UNIQUE,
    student_id VARCHAR(50),
    phone VARCHAR(50),
    course VARCHAR(100),
    year VARCHAR(50),
    semester VARCHAR(100),
    city VARCHAR(100),
    password VARCHAR(255),
    role ENUM('student','admin') DEFAULT 'student'
  );
  `;

  // ✅ Ensure `subjects` table exists
  const createSubjectsTable = `
  CREATE TABLE IF NOT EXISTS subjects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    credits INT NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
  `;

  db.query(createSubjectsTable, (err) => {
    if (err) console.error("❌ Failed to ensure subjects table:", err);
    else console.log("✅ Subjects table ready.");
  });

  // ✅ Ensure `grades` table exists
  const createGradesTable = `
  CREATE TABLE IF NOT EXISTS grades (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    subject_id INT NOT NULL,
    grade DECIMAL(5,2) NOT NULL,
    semester VARCHAR(50),
    academic_year VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
    UNIQUE KEY unique_grade (student_id, subject_id, semester, academic_year)
  );
  `;

  db.query(createGradesTable, (err) => {
    if (err) console.error("❌ Failed to ensure grades table:", err);
    else console.log("✅ Grades table ready.");
  });

  // ✅ Ensure `student_subjects` table exists (for subject enrollment)
  const createStudentSubjectsTable = `
  CREATE TABLE IF NOT EXISTS student_subjects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    subject_id INT NOT NULL,
    enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
    UNIQUE KEY unique_enrollment (student_id, subject_id)
  );
  `;

  db.query(createStudentSubjectsTable, (err) => {
    if (err) console.error("❌ Failed to ensure student_subjects table:", err);
    else console.log("✅ Student subjects table ready.");
  });

  // ✅ Ensure `announcements` table exists
  const createAnnouncementsTable = `
  CREATE TABLE IF NOT EXISTS announcements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    author_id INT NOT NULL,
    priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
  );
  `;

  db.query(createAnnouncementsTable, (err) => {
    if (err) console.error("❌ Failed to ensure announcements table:", err);
    else console.log("✅ Announcements table ready.");
  });

  // ✅ Add year column if it doesn't exist (for existing databases)
  const addYearColumn = `
  ALTER TABLE users 
  ADD COLUMN IF NOT EXISTS year VARCHAR(50) AFTER course
  `;

  db.query(addYearColumn, (err) => {
    if (err && !err.message.includes('Duplicate column')) {
      console.log("ℹ️ Year column already exists or table needs update.");
    }
  });

  // ✅ Fix role column for existing users (set to 'student' if NULL)
  const fixRoleColumn = `
  UPDATE users SET role = 'student' WHERE role IS NULL OR role = ''
  `;

  db.query(fixRoleColumn, (err) => {
    if (err) {
      console.log("ℹ️ Role column fix:", err.message);
    } else {
      console.log("✅ Role column fixed for existing users.");
    }
  });

  // ✅ Auto-create admin if missing
  const adminEmail = "admin@gmail.com";
  const adminPassword = "Raffy145";

  db.query("SELECT * FROM users WHERE email = ?", [adminEmail], (err, result) => {
    if (err) {
      console.error("❌ Error checking admin:", err);
      return;
    }

    if (result.length === 0) {
      db.query(
        "INSERT INTO users (first_name, last_name, email, password, role) VALUES ('Admin', 'User', ?, ?, 'admin')",
        [adminEmail, adminPassword],
        (insertErr) => {
          if (insertErr) console.error("❌ Failed to create admin:", insertErr);
          else console.log("✅ Default admin created: admin@gmail.com / Raffy145");
        }
      );
    }
  });

  // ✅ Registration Route
  app.post("/register", (req, res) => {
    const {
      first_name,
      middle_name,
      last_name,
      email,
      student_id,
      phone,
      course,
      year,
      semester,
      city,
      password,
      confirm_password,
    } = req.body;

    if (!first_name || !last_name || !email || !password || !confirm_password) {
      return res.status(400).json({ error: "Missing required fields." });
    }

    if (password !== confirm_password) {
      return res.status(400).json({ error: "Passwords do not match." });
    }

    // ✅ Check if email already exists
    const checkEmailQuery = "SELECT * FROM users WHERE email = ?";
    db.query(checkEmailQuery, [email], (checkErr, results) => {
      if (checkErr) {
        console.error("❌ Database check error:", checkErr);
        return res.status(500).json({ error: "Database check failed." });
      }

      if (results.length > 0) {
        return res.status(400).json({ error: "Email already registered." });
      }

      // ✅ Insert new student
      const insertQuery = `
        INSERT INTO users 
        (first_name, middle_name, last_name, email, student_id, phone, course, year, semester, city, password, role)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'student')
      `;

      db.query(
        insertQuery,
        [
          first_name,
          middle_name || "",
          last_name,
          email,
          student_id || "",
          phone || "",
          course || "",
          year || "",
          semester || "",
          city || "",
          password,
        ],
        (insertErr, result) => {
          if (insertErr) {
            console.error("❌ Insert error:", insertErr);
            return res.status(500).json({ error: "Failed to register user." });
          }

          console.log("✅ User registered successfully:", result.insertId);
          res.status(200).json({ success: true, message: "🎉 Registration successful!" });
        }
      );
    });
  });

  // ✅ Login Route
  app.post("/login", (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Missing fields" });
    }

    const sql = "SELECT * FROM users WHERE email = ? AND password = ?";
    db.query(sql, [email, password], (err, result) => {
      if (err) {
        console.error("❌ Database error:", err);
        return res.status(500).json({ success: false, message: "Database error" });
      }

      if (result.length === 0) {
        return res.status(401).json({ success: false, message: "Invalid credentials" });
      }

      const user = result[0];
      console.log(`✅ ${user.role} logged in: ${user.email}`);
      res.json({
        success: true,
        message: "Login successful",
        role: user.role,
        user: {
          id: user.id,
          first_name: user.first_name,
          middle_name: user.middle_name,
          last_name: user.last_name,
          email: user.email,
          student_id: user.student_id,
          phone: user.phone,
          course: user.course,
          year: user.year,
          semester: user.semester,
          city: user.city
        }
      });
    });
  });

  // ✅ Fetch all students (Admin view)
  app.get("/users", (req, res) => {
    const sql = "SELECT * FROM users WHERE role = 'student'";
    db.query(sql, (err, results) => {
      if (err) {
        console.error("❌ Failed to fetch users:", err);
        return res.status(500).json({ error: "Database error occurred." });
      }
      res.status(200).json(results);
    });
  });

  // ✅ Debug endpoint - Get all users (including admins)
  app.get("/debug/users", (req, res) => {
    const sql = "SELECT * FROM users";
    db.query(sql, (err, results) => {
      if (err) {
        console.error("❌ Failed to fetch all users:", err);
        return res.status(500).json({ error: "Database error occurred." });
      }
      console.log("🔍 All users in database:", results);
      res.status(200).json(results);
    });
  });

  // ✅ Add new student (Admin)
  app.post("/users", (req, res) => {
    const {
      first_name,
      middle_name,
      last_name,
      email,
      password,
      student_id,
      phone,
      course,
      year,
      semester,
      city
    } = req.body;

    // Validate required fields
    if (!first_name || !last_name || !email || !password || !student_id) {
      return res.status(400).json({ 
        success: false, 
        message: "Missing required fields (first_name, last_name, email, password, student_id)" 
      });
    }

    // Check if email or student_id already exists
    const checkQuery = "SELECT * FROM users WHERE email = ? OR student_id = ?";
    db.query(checkQuery, [email, student_id], (checkErr, results) => {
      if (checkErr) {
        console.error("❌ Database check error:", checkErr);
        return res.status(500).json({ success: false, message: "Database check failed." });
      }

      if (results.length > 0) {
        return res.status(409).json({ 
          success: false, 
          message: "Email or Student ID already exists." 
        });
      }

      // Insert new student
      const insertQuery = `
        INSERT INTO users 
        (first_name, middle_name, last_name, email, password, student_id, phone, course, year, semester, city, role)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'student')
      `;

      db.query(
        insertQuery,
        [
          first_name,
          middle_name || "",
          last_name,
          email,
          password,
          student_id,
          phone || "",
          course || "",
          year || "",
          semester || "",
          city || ""
        ],
        (insertErr, result) => {
          if (insertErr) {
            console.error("❌ Insert error:", insertErr);
            return res.status(500).json({ success: false, message: "Failed to add student." });
          }

          console.log("✅ Student added successfully:", result.insertId);
          res.status(200).json({ 
            success: true, 
            message: "Student added successfully!",
            studentId: result.insertId
          });
        }
      );
    });
  });

  // ✅ Update student (Admin)
  app.put("/users/:id", (req, res) => {
    const userId = req.params.id;
    const {
      first_name,
      middle_name,
      last_name,
      email,
      password,
      student_id,
      phone,
      course,
      year,
      semester,
      city
    } = req.body;

    console.log("🔍 Update request for user ID:", userId);
    console.log("📝 Update data:", req.body);

    // Validate required fields
    if (!first_name || !last_name || !email || !student_id) {
      return res.status(400).json({ 
        success: false, 
        message: "Missing required fields (first_name, last_name, email, student_id)" 
      });
    }

    // Check if student exists - let's check all users first for debugging
    const debugQuery = "SELECT * FROM users WHERE id = ?";
    db.query(debugQuery, [userId], (debugErr, debugResults) => {
      if (debugErr) {
        console.error("❌ Debug query error:", debugErr);
        return res.status(500).json({ success: false, message: "Database check failed." });
      }

      console.log("🔍 Debug - Found user:", debugResults);

      // Now check with role filter - be more flexible for existing users
      const checkQuery = "SELECT * FROM users WHERE id = ? AND (role = 'student' OR role IS NULL OR role = '')";
      db.query(checkQuery, [userId], (checkErr, results) => {
        if (checkErr) {
          console.error("❌ Database check error:", checkErr);
          return res.status(500).json({ success: false, message: "Database check failed." });
        }

        console.log("🔍 Check query results:", results);

        if (results.length === 0) {
          console.log("❌ Student not found with ID:", userId);
          return res.status(404).json({ 
            success: false, 
            message: "Student not found." 
          });
        }

      // Check if email or student_id already exists for other users
      const duplicateQuery = "SELECT * FROM users WHERE (email = ? OR student_id = ?) AND id != ?";
      db.query(duplicateQuery, [email, student_id, userId], (dupErr, dupResults) => {
        if (dupErr) {
          console.error("❌ Duplicate check error:", dupErr);
          return res.status(500).json({ success: false, message: "Duplicate check failed." });
        }

        if (dupResults.length > 0) {
          return res.status(409).json({ 
            success: false, 
            message: "Email or Student ID already exists for another student." 
          });
        }

        // Build update query dynamically based on provided fields
        let updateQuery = `
          UPDATE users SET 
          first_name = ?, middle_name = ?, last_name = ?, email = ?, 
          student_id = ?, phone = ?, course = ?, year = ?, semester = ?, city = ?, role = 'student'
        `;
        let updateValues = [
          first_name,
          middle_name || "",
          last_name,
          email,
          student_id,
          phone || "",
          course || "",
          year || "",
          semester || "",
          city || ""
        ];

        // Add password to update if provided
        if (password && password.trim() !== "") {
          updateQuery += ", password = ?";
          updateValues.push(password);
        }

        updateQuery += " WHERE id = ?";
        updateValues.push(userId);

        db.query(updateQuery, updateValues, (updateErr, result) => {
          if (updateErr) {
            console.error("❌ Update error:", updateErr);
            return res.status(500).json({ success: false, message: "Failed to update student." });
          }

          console.log("✅ Student updated successfully:", userId);
          res.status(200).json({ 
            success: true, 
            message: "Student updated successfully!"
          });
        });
      });
      });
    });
  });

  // ✅ Delete student (Admin)
  app.delete("/users/:id", (req, res) => {
    const userId = req.params.id;

    // Check if student exists
    const checkQuery = "SELECT * FROM users WHERE id = ? AND role = 'student'";
    db.query(checkQuery, [userId], (checkErr, results) => {
      if (checkErr) {
        console.error("❌ Database check error:", checkErr);
        return res.status(500).json({ success: false, message: "Database check failed." });
      }

      if (results.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: "Student not found." 
        });
      }

      // Delete student
      const deleteQuery = "DELETE FROM users WHERE id = ? AND role = 'student'";
      db.query(deleteQuery, [userId], (deleteErr, result) => {
        if (deleteErr) {
          console.error("❌ Delete error:", deleteErr);
          return res.status(500).json({ success: false, message: "Failed to delete student." });
        }

        console.log("✅ Student deleted successfully:", userId);
        res.status(200).json({ 
          success: true, 
          message: "Student deleted successfully!"
        });
      });
    });
  });

  // ✅ SUBJECTS CRUD ENDPOINTS

  // Get all subjects
  app.get("/subjects", (req, res) => {
    const sql = "SELECT * FROM subjects ORDER BY name";
    db.query(sql, (err, results) => {
      if (err) {
        console.error("❌ Failed to fetch subjects:", err);
        return res.status(500).json({ error: "Database error occurred." });
      }
      console.log(`📚 Found ${results.length} subjects in database`);
      if (results.length > 0) {
        console.log("Sample subject:", results[0]);
      }
      res.status(200).json(results);
    });
  });

  // Add new subject
  app.post("/subjects", (req, res) => {
    const { name, code, credits, description } = req.body;

    if (!name || !code || !credits) {
      return res.status(400).json({ 
        success: false, 
        message: "Missing required fields (name, code, credits)" 
      });
    }

    // Check if code already exists
    const checkQuery = "SELECT * FROM subjects WHERE code = ?";
    db.query(checkQuery, [code], (checkErr, results) => {
      if (checkErr) {
        console.error("❌ Database check error:", checkErr);
        return res.status(500).json({ success: false, message: "Database check failed." });
      }

      if (results.length > 0) {
        return res.status(409).json({ 
          success: false, 
          message: "Subject code already exists." 
        });
      }

      // Insert new subject
      const insertQuery = "INSERT INTO subjects (name, code, credits, description) VALUES (?, ?, ?, ?)";
      db.query(insertQuery, [name, code, credits, description || ""], (insertErr, result) => {
        if (insertErr) {
          console.error("❌ Insert error:", insertErr);
          return res.status(500).json({ success: false, message: "Failed to add subject." });
        }

        console.log("✅ Subject added successfully:", result.insertId);
        res.status(200).json({ 
          success: true, 
          message: "Subject added successfully!",
          subjectId: result.insertId
        });
      });
    });
  });

  // Update subject
  app.put("/subjects/:id", (req, res) => {
    const subjectId = req.params.id;
    const { name, code, credits, description } = req.body;

    if (!name || !code || !credits) {
      return res.status(400).json({ 
        success: false, 
        message: "Missing required fields (name, code, credits)" 
      });
    }

    // Check if subject exists
    const checkQuery = "SELECT * FROM subjects WHERE id = ?";
    db.query(checkQuery, [subjectId], (checkErr, results) => {
      if (checkErr) {
        console.error("❌ Database check error:", checkErr);
        return res.status(500).json({ success: false, message: "Database check failed." });
      }

      if (results.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: "Subject not found." 
        });
      }

      // Check if code already exists for other subjects
      const duplicateQuery = "SELECT * FROM subjects WHERE code = ? AND id != ?";
      db.query(duplicateQuery, [code, subjectId], (dupErr, dupResults) => {
        if (dupErr) {
          console.error("❌ Duplicate check error:", dupErr);
          return res.status(500).json({ success: false, message: "Duplicate check failed." });
        }

        if (dupResults.length > 0) {
          return res.status(409).json({ 
            success: false, 
            message: "Subject code already exists for another subject." 
          });
        }

        // Update subject
        const updateQuery = "UPDATE subjects SET name = ?, code = ?, credits = ?, description = ? WHERE id = ?";
      db.query(updateQuery, [name, code, credits, description || "", subjectId], (updateErr, result) => {
        if (updateErr) {
          console.error("❌ Update error:", updateErr);
          return res.status(500).json({ success: false, message: "Failed to update subject.", error: updateErr.sqlMessage || updateErr.message });
        }

          console.log("✅ Subject updated successfully:", subjectId);
          res.status(200).json({ 
            success: true, 
            message: "Subject updated successfully!"
          });
        });
      });
    });
  });

  // Delete subject
  app.delete("/subjects/:id", (req, res) => {
    const subjectId = req.params.id;

    // Check if subject exists
    const checkQuery = "SELECT * FROM subjects WHERE id = ?";
    db.query(checkQuery, [subjectId], (checkErr, results) => {
      if (checkErr) {
        console.error("❌ Database check error:", checkErr);
        return res.status(500).json({ success: false, message: "Database check failed." });
      }

      if (results.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: "Subject not found." 
        });
      }

      // Delete subject
      const deleteQuery = "DELETE FROM subjects WHERE id = ?";
      db.query(deleteQuery, [subjectId], (deleteErr, result) => {
        if (deleteErr) {
          console.error("❌ Delete error:", deleteErr);
          return res.status(500).json({ success: false, message: "Failed to delete subject.", error: deleteErr.sqlMessage || deleteErr.message });
        }

        console.log("✅ Subject deleted successfully:", subjectId);
        res.status(200).json({ 
          success: true, 
          message: "Subject deleted successfully!"
        });
      });
    });
  });

  // ✅ ANNOUNCEMENTS CRUD ENDPOINTS

  // Get all announcements
  app.get("/announcements", (req, res) => {
    const sql = `
      SELECT a.*, u.first_name, u.last_name 
      FROM announcements a 
      LEFT JOIN users u ON a.author_id = u.id 
      ORDER BY a.created_at DESC
    `;
    db.query(sql, (err, results) => {
      if (err) {
        console.error("❌ Failed to fetch announcements:", err);
        return res.status(500).json({ error: "Database error occurred." });
      }
      res.status(200).json(results);
    });
  });

  // Add new announcement
  app.post("/announcements", (req, res) => {
    const { title, content, priority, author_id } = req.body;

    if (!title || !content || !author_id) {
      return res.status(400).json({ 
        success: false, 
        message: "Missing required fields (title, content, author_id)" 
      });
    }

    // Insert new announcement
    const insertQuery = "INSERT INTO announcements (title, content, priority, author_id) VALUES (?, ?, ?, ?)";
    db.query(insertQuery, [title, content, priority || 'medium', author_id], (insertErr, result) => {
      if (insertErr) {
        console.error("❌ Insert error:", insertErr);
        return res.status(500).json({ success: false, message: "Failed to add announcement." });
      }

      console.log("✅ Announcement added successfully:", result.insertId);
      res.status(200).json({ 
        success: true, 
        message: "Announcement added successfully!",
        announcementId: result.insertId
      });
    });
  });

  // Update announcement
  app.put("/announcements/:id", (req, res) => {
    const announcementId = req.params.id;
    const { title, content, priority, is_active } = req.body;

    if (!title || !content) {
      return res.status(400).json({ 
        success: false, 
        message: "Missing required fields (title, content)" 
      });
    }

    // Check if announcement exists
    const checkQuery = "SELECT * FROM announcements WHERE id = ?";
    db.query(checkQuery, [announcementId], (checkErr, results) => {
      if (checkErr) {
        console.error("❌ Database check error:", checkErr);
        return res.status(500).json({ success: false, message: "Database check failed." });
      }

      if (results.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: "Announcement not found." 
        });
      }

      // Update announcement
      const updateQuery = "UPDATE announcements SET title = ?, content = ?, priority = ?, is_active = ? WHERE id = ?";
      db.query(updateQuery, [title, content, priority || 'medium', is_active !== undefined ? is_active : true, announcementId], (updateErr, result) => {
        if (updateErr) {
          console.error("❌ Update error:", updateErr);
          return res.status(500).json({ success: false, message: "Failed to update announcement.", error: updateErr.sqlMessage || updateErr.message });
        }

        console.log("✅ Announcement updated successfully:", announcementId);
        res.status(200).json({ 
          success: true, 
          message: "Announcement updated successfully!"
        });
      });
    });
  });

  // Delete announcement
  app.delete("/announcements/:id", (req, res) => {
    const announcementId = req.params.id;

    // Check if announcement exists
    const checkQuery = "SELECT * FROM announcements WHERE id = ?";
    db.query(checkQuery, [announcementId], (checkErr, results) => {
      if (checkErr) {
        console.error("❌ Database check error:", checkErr);
        return res.status(500).json({ success: false, message: "Database check failed." });
      }

      if (results.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: "Announcement not found." 
        });
      }

      // Delete announcement
      const deleteQuery = "DELETE FROM announcements WHERE id = ?";
      db.query(deleteQuery, [announcementId], (deleteErr, result) => {
        if (deleteErr) {
          console.error("❌ Delete error:", deleteErr);
          return res.status(500).json({ success: false, message: "Failed to delete announcement.", error: deleteErr.sqlMessage || deleteErr.message });
        }

        console.log("✅ Announcement deleted successfully:", announcementId);
        res.status(200).json({ 
          success: true, 
          message: "Announcement deleted successfully!"
        });
      });
    });
  });

  // ✅ GRADES CRUD ENDPOINTS

  // Get grades for a specific student and subject
  app.get("/grades/:studentId/:subjectId", (req, res) => {
    const { studentId, subjectId } = req.params;
    const sql = `
      SELECT g.*, s.name as subject_name, s.code as subject_code,
            u.first_name, u.last_name, u.student_id
      FROM grades g
      JOIN subjects s ON g.subject_id = s.id
      JOIN users u ON g.student_id = u.id
      WHERE g.student_id = ? AND g.subject_id = ?
      ORDER BY g.academic_year DESC, g.semester DESC
    `;
    db.query(sql, [studentId, subjectId], (err, results) => {
      if (err) {
        console.error("❌ Failed to fetch grades:", err);
        return res.status(500).json({ error: "Database error occurred." });
      }
      res.status(200).json(results);
    });
  });

  // NOTE: grades for a student are handled by a single consolidated route further down in this file.
  // Removed duplicate/older route here to avoid confusion. See the canonical handler below.

  // Add new grade
  app.post("/grades", (req, res) => {
    const { student_id, subject_id, grade, semester, academic_year } = req.body;

    console.log(`📝 Adding grade - student_id: ${student_id} (type: ${typeof student_id}), subject_id: ${subject_id}, grade: ${grade}`);
    
    // Debug: Check if student exists
    db.query("SELECT * FROM users WHERE id = ?", [student_id], (err, results) => {
      if (err) {
        console.error("❌ Error checking student:", err);
      } else {
        console.log(`🔍 Student check results:`, results);
      }
    });

    // Debug: Check if subject exists
    db.query("SELECT * FROM subjects WHERE id = ?", [subject_id], (err, results) => {
      if (err) {
        console.error("❌ Error checking subject:", err);
      } else {
        console.log(`📚 Subject check results:`, results);
      }
    });

    // Validate required fields - only student_id, subject_id, and grade are required
    if (!student_id || !subject_id || grade === undefined || grade === null || grade === "") {
      return res.status(400).json({ 
        success: false, 
        message: "Missing required fields (student_id, subject_id, grade)" 
      });
    }

    // Convert student_id to integer to ensure it matches the database type
    const studentIdInt = parseInt(student_id);
    const subjectIdInt = parseInt(subject_id);
    
    if (isNaN(studentIdInt)) {
      console.error(`❌ Invalid student_id: ${student_id}`);
      return res.status(400).json({ 
        success: false, 
        message: "Invalid student_id format. Must be a number." 
      });
    }
    
    if (isNaN(subjectIdInt)) {
      console.error(`❌ Invalid subject_id: ${subject_id}`);
      return res.status(400).json({ 
        success: false, 
        message: "Invalid subject_id format. Must be a number." 
      });
    }

    // Handle NULL and empty values for semester and academic_year
    const semesterValue = (semester && semester.trim() !== '') ? semester : null;
    const academicYearValue = (academic_year && academic_year.trim() !== '') ? academic_year : null;
    
    console.log(`📝 Processed values - student_id: ${studentIdInt}, subject_id: ${subjectIdInt}, grade: ${grade}`);

    // Check if grade already exists for this student/subject/semester/year
    // Handle NULL values properly in the check
    let checkQuery, checkParams;
    if (semesterValue && academicYearValue) {
      // Full check with semester and academic_year
      checkQuery = "SELECT * FROM grades WHERE student_id = ? AND subject_id = ? AND COALESCE(semester, '') = COALESCE(?, '') AND COALESCE(academic_year, '') = COALESCE(?, '')";
      checkParams = [studentIdInt, subjectIdInt, semesterValue, academicYearValue];
    } else {
      // Check for entries with NULL or empty semester/academic_year
      checkQuery = "SELECT * FROM grades WHERE student_id = ? AND subject_id = ? AND (semester IS NULL OR semester = '' OR semester = ?) AND (academic_year IS NULL OR academic_year = '' OR academic_year = ?)";
      checkParams = [studentIdInt, subjectIdInt, semesterValue || '', academicYearValue || ''];
    }
    
    console.log(`🔍 Checking for existing grade with query:`, checkQuery, checkParams);
    
    db.query(checkQuery, checkParams, (checkErr, results) => {
      if (checkErr) {
        console.error("❌ Database check error:", checkErr);
        return res.status(500).json({ success: false, message: "Database check failed." });
      }

      if (results.length > 0) {
        // Instead of blocking, return the existing grade ID so admin can update it
        return res.status(409).json({ 
          success: false, 
          message: `Grade already exists for this combination. Use Edit to update the existing grade (ID: ${results[0].id}).`,
          existingGradeId: results[0].id
        });
      }

      // Insert new grade with proper NULL handling
      const insertQuery = "INSERT INTO grades (student_id, subject_id, grade, semester, academic_year) VALUES (?, ?, ?, ?, ?)";
      console.log(`💾 Inserting grade with values:`, [studentIdInt, subjectIdInt, grade, semesterValue, academicYearValue]);
      db.query(insertQuery, [studentIdInt, subjectIdInt, grade, semesterValue, academicYearValue], (insertErr, result) => {
        if (insertErr) {
          console.error("❌ Insert error:", insertErr);
          return res.status(500).json({ success: false, message: "Failed to add grade." });
        }

        console.log("✅ Grade added successfully:", result.insertId);
        res.status(200).json({ 
          success: true, 
          message: "Grade added successfully!",
          gradeId: result.insertId
        });
      });
    });
  });

  // Update grade
  app.put("/grades/:id", (req, res) => {
    const gradeId = req.params.id;
    const { grade, semester, academic_year } = req.body;

    if (!grade) {
      return res.status(400).json({ 
        success: false, 
        message: "Missing required field (grade)" 
      });
    }

    // Check if grade exists
    const checkQuery = "SELECT * FROM grades WHERE id = ?";
    db.query(checkQuery, [gradeId], (checkErr, results) => {
      if (checkErr) {
        console.error("❌ Database check error:", checkErr);
        return res.status(500).json({ success: false, message: "Database check failed." });
      }

      if (results.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: "Grade not found." 
        });
      }

      // Update grade
      const updateQuery = "UPDATE grades SET grade = ?, semester = ?, academic_year = ? WHERE id = ?";
      db.query(updateQuery, [grade, semester || results[0].semester, academic_year || results[0].academic_year, gradeId], (updateErr, result) => {
        if (updateErr) {
          console.error("❌ Update error:", updateErr);
          return res.status(500).json({ success: false, message: "Failed to update grade." });
        }

        console.log("✅ Grade updated successfully:", gradeId);
        res.status(200).json({ 
          success: true, 
          message: "Grade updated successfully!"
        });
      });
    });
  });

  // Delete grade
  app.delete("/grades/:id", (req, res) => {
    const gradeId = req.params.id;

    // Check if grade exists
    const checkQuery = "SELECT * FROM grades WHERE id = ?";
    db.query(checkQuery, [gradeId], (checkErr, results) => {
      if (checkErr) {
        console.error("❌ Database check error:", checkErr);
        return res.status(500).json({ success: false, message: "Database check failed." });
      }

      if (results.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: "Grade not found." 
        });
      }

      // Delete grade
      const deleteQuery = "DELETE FROM grades WHERE id = ?";
      db.query(deleteQuery, [gradeId], (deleteErr, result) => {
        if (deleteErr) {
          console.error("❌ Delete error:", deleteErr);
          return res.status(500).json({ success: false, message: "Failed to delete grade." });
        }

        console.log("✅ Grade deleted successfully:", gradeId);
        res.status(200).json({ 
          success: true, 
          message: "Grade deleted successfully!"
        });
      });
    });
  });

  // ✅ STUDENT SUBJECT ENROLLMENT ENDPOINTS

  // Enroll student in a subject
  app.post("/enrollments", (req, res) => {
    const { student_id, subject_id } = req.body;

    if (!student_id || !subject_id) {
      return res.status(400).json({ 
        success: false, 
        message: "Missing required fields (student_id, subject_id)" 
      });
    }

    // Check if enrollment already exists
    const checkQuery = "SELECT * FROM student_subjects WHERE student_id = ? AND subject_id = ?";
    db.query(checkQuery, [student_id, subject_id], (checkErr, results) => {
      if (checkErr) {
        console.error("❌ Database check error:", checkErr);
        return res.status(500).json({ success: false, message: "Database check failed." });
      }

      if (results.length > 0) {
        return res.status(409).json({ 
          success: false, 
          message: "Student is already enrolled in this subject." 
        });
      }

      // Insert enrollment
      const insertQuery = "INSERT INTO student_subjects (student_id, subject_id) VALUES (?, ?)";
      db.query(insertQuery, [student_id, subject_id], (insertErr, result) => {
        if (insertErr) {
          console.error("❌ Insert error:", insertErr);
          return res.status(500).json({ success: false, message: "Failed to enroll in subject." });
        }

        console.log("✅ Student enrolled in subject successfully:", result.insertId);
        res.status(200).json({ 
          success: true, 
          message: "Successfully enrolled in subject!",
          enrollmentId: result.insertId
        });
      });
    });
  });

  // Unenroll student from a subject
  app.delete("/enrollments/:studentId/:subjectId", (req, res) => {
    const { studentId, subjectId } = req.params;

    // Check if enrollment exists
    const checkQuery = "SELECT * FROM student_subjects WHERE student_id = ? AND subject_id = ?";
    db.query(checkQuery, [studentId, subjectId], (checkErr, results) => {
      if (checkErr) {
        console.error("❌ Database check error:", checkErr);
        return res.status(500).json({ success: false, message: "Database check failed." });
      }

      if (results.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: "Enrollment not found." 
        });
      }

      // Delete enrollment
      const deleteQuery = "DELETE FROM student_subjects WHERE student_id = ? AND subject_id = ?";
      db.query(deleteQuery, [studentId, subjectId], (deleteErr, result) => {
        if (deleteErr) {
          console.error("❌ Delete error:", deleteErr);
          return res.status(500).json({ success: false, message: "Failed to unenroll from subject." });
        }

        console.log("✅ Student unenrolled from subject successfully");
        res.status(200).json({ 
          success: true, 
          message: "Successfully unenrolled from subject!"
        });
      });
    });
  });

  // Get all subjects enrolled by a student
  app.get("/enrollments/student/:studentId", (req, res) => {
    const studentId = req.params.studentId;
    const sql = `
      SELECT ss.*, s.name as subject_name, s.code as subject_code, s.credits, s.description
      FROM student_subjects ss
      JOIN subjects s ON ss.subject_id = s.id
      WHERE ss.student_id = ?
      ORDER BY s.name
    `;
    db.query(sql, [studentId], (err, results) => {
      if (err) {
        console.error("❌ Failed to fetch enrolled subjects:", err);
        return res.status(500).json({ error: "Database error occurred." });
      }
      res.status(200).json(results);
    });
  });

  // Get all students enrolled in a subject
  app.get("/enrollments/subject/:subjectId", (req, res) => {
    const subjectId = req.params.subjectId;
    const sql = `
      SELECT ss.*, u.id as user_id, u.first_name, u.last_name, u.student_id, u.email
      FROM student_subjects ss
      JOIN users u ON ss.student_id = u.id
      WHERE ss.subject_id = ?
      ORDER BY u.last_name, u.first_name
    `;
    db.query(sql, [subjectId], (err, results) => {
      if (err) {
        console.error("❌ Failed to fetch enrolled students:", err);
        return res.status(500).json({ error: "Database error occurred." });
      }
      res.status(200).json(results);
    });
  });

  // Get all available subjects (not enrolled by student)
  app.get("/subjects/available/:studentId", (req, res) => {
    const studentId = req.params.studentId;
    const sql = `
      SELECT s.* FROM subjects s
      WHERE s.id NOT IN (
        SELECT subject_id FROM student_subjects WHERE student_id = ?
      )
      ORDER BY s.name
    `;
    db.query(sql, [studentId], (err, results) => {
      if (err) {
        console.error("❌ Failed to fetch available subjects:", err);
        return res.status(500).json({ error: "Database error occurred." });
      }
      res.status(200).json(results);
    });
  });

  // ✅ Get grades for a specific student
  app.get("/grades/student/:studentId", (req, res) => {
    const studentId = req.params.studentId;
    console.log(`🔍 Fetching grades for student ID: ${studentId}`);
    
    // First, verify the student exists
    const checkStudentSql = "SELECT * FROM users WHERE id = ? AND role = 'student'";
    db.query(checkStudentSql, [studentId], (checkErr, studentResults) => {
      if (checkErr) {
        console.error("❌ Error checking student:", checkErr);
        return res.status(500).json({ error: "Database error occurred." });
      }
      
      if (studentResults.length === 0) {
        console.error(`❌ No student found with ID: ${studentId}`);
        return res.status(404).json({ error: "Student not found" });
      }
      
      console.log(`✅ Found student: ${studentResults[0].first_name} ${studentResults[0].last_name}`);
      
      const sql = `
        SELECT g.*, s.name as subject_name, s.code as subject_code, s.credits,
              u.id as user_id, u.first_name, u.last_name, u.student_id as user_student_id
        FROM grades g
        JOIN subjects s ON g.subject_id = s.id
        JOIN users u ON g.student_id = u.id
        WHERE g.student_id = ?
        ORDER BY g.academic_year DESC, g.semester DESC, s.name ASC
      `;
      
      db.query(sql, [studentId], (err, results) => {
        if (err) {
          console.error("❌ Failed to fetch student grades:", err);
          return res.status(500).json({ error: "Database error occurred." });
        }
        
        console.log(`✅ Found ${results.length} grades for student ${studentId}`);
        if (results.length === 0) {
          console.log("ℹ️ No grades found in database for this student");
        } else {
          console.log("📊 First grade found:", results[0]);
        }
        
        res.status(200).json(results);
      });
    });
  });

  // ✅ DEBUG: Get all grades (for debugging)
  app.get("/debug/grades", (req, res) => {
    const sql = `
      SELECT g.*, s.name as subject_name, s.code as subject_code,
            u.id as user_id, u.first_name, u.last_name, u.student_id as user_student_id,
            g.student_id as grade_student_id
      FROM grades g
      LEFT JOIN subjects s ON g.subject_id = s.id
      LEFT JOIN users u ON g.student_id = u.id
      ORDER BY g.id DESC
      LIMIT 50
    `;
    db.query(sql, (err, results) => {
      if (err) {
        console.error("❌ Failed to fetch debug grades:", err);
        return res.status(500).json({ error: "Database error occurred." });
      }
      console.log(`🔍 Debug: Found ${results.length} grades in database`);
      console.log("Sample grade entry:", results[0]);
      res.status(200).json(results);
    });
  });

  // ✅ Start the server
  const PORT = 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
