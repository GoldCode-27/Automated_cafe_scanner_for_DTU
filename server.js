
import express from 'express';
import sqlite3Pkg from 'sqlite3';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import os from 'os';

const sqlite3 = sqlite3Pkg.verbose();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const dbPath = path.resolve(__dirname, 'meals.db');
const db = new sqlite3.Database(dbPath);

app.use(cors());
app.use(express.json());

// Initialize Database Schema
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      id_number TEXT UNIQUE NOT NULL,
      department TEXT,
      email TEXT,
      assigned_cafe TEXT NOT NULL,
      photo_url TEXT,
      qr_code_data TEXT UNIQUE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS scans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER,
      meal_type TEXT,
      scan_time DATETIME DEFAULT CURRENT_TIMESTAMP,
      cafe_location TEXT,
      FOREIGN KEY (student_id) REFERENCES students(id)
    )
  `);
});

// Helper: Get Meal Type
function getMealType() {
  const h = new Date().getHours();
  if (h >= 6 && h < 10) return 'Breakfast';
  if (h >= 11 && h < 15) return 'Lunch';
  if (h >= 17 && h < 21) return 'Dinner';
  return 'None';
}

// --- API Endpoints ---
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'online', 
    database: 'connected', 
    os: os.platform(),
    load: os.loadavg(),
    time: new Date().toISOString() 
  });
});

app.get('/api/students', (req, res) => {
  db.all('SELECT * FROM students', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/students', (req, res) => {
  const { full_name, id_number, department, email, assigned_cafe, photo_url } = req.body;
  const qr_data = `DTU-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  
  const sql = `INSERT INTO students (full_name, id_number, department, email, assigned_cafe, photo_url, qr_code_data) VALUES (?, ?, ?, ?, ?, ?, ?)`;
  db.run(sql, [full_name, id_number, department, email, assigned_cafe, photo_url, qr_data], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID, qr_data });
  });
});

app.delete('/api/students/:id', (req, res) => {
  const id = req.params.id;
  db.run('DELETE FROM scans WHERE student_id = ?', [id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    db.run('DELETE FROM students WHERE id = ?', [id], (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, message: `Student ${id} and their scans removed.` });
    });
  });
});

app.post('/api/scan', (req, res) => {
  const { qr_data, cafe_location } = req.body;
  const meal = getMealType();

  // Special "Integration Test" mode allows scanning outside meal times if the QR data starts with 'DTU-TEST'
  const isTest = qr_data.startsWith('DTU-TEST');
  const effectiveMeal = isTest ? (meal === 'None' ? 'Test-Meal' : meal) : meal;

  if (effectiveMeal === 'None' && !isTest) return res.status(400).json({ error: 'Not currently meal time' });

  db.get('SELECT * FROM students WHERE qr_code_data = ?', [qr_data], (err, student) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!student) return res.status(404).json({ error: 'Student not found in DTU database' });

    if (student.assigned_cafe !== cafe_location && !isTest) {
      return res.status(403).json({ error: `WRONG CAFE! This student must eat at ${student.assigned_cafe}` });
    }

    const today = new Date().toISOString().split('T')[0];
    const checkSql = `SELECT * FROM scans WHERE student_id = ? AND meal_type = ? AND date(scan_time) = date(?)`;
    
    db.get(checkSql, [student.id, effectiveMeal, today], (err, alreadyScanned) => {
      if (err) return res.status(500).json({ error: err.message });
      if (alreadyScanned && !isTest) {
        return res.status(409).json({ error: `ALREADY SCANNED: Student already ate ${effectiveMeal} today` });
      }

      const insertScan = `INSERT INTO scans (student_id, meal_type, cafe_location) VALUES (?, ?, ?)`;
      db.run(insertScan, [student.id, effectiveMeal, cafe_location], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true, student, meal: effectiveMeal });
      });
    });
  });
});

// Discovery: Find Local IP
const nets = os.networkInterfaces();
let localIp = 'localhost';
for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
        if (net.family === 'IPv4' && !net.internal) {
            localIp = net.address;
        }
    }
}

const PORT = 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`
  --------------------------------------------------
  DTU MEAL SYSTEM SERVER IS LIVE
  
  FOR MOBILE PHONES TO CONNECT:
  1. Connect phones to the SAME Wi-Fi as this laptop.
  2. Open browser on phone and go to: http://${localIp}:5173
  
  Database API is running at: http://${localIp}:${PORT}
  --------------------------------------------------
  `);
});
