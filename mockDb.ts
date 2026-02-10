
import { Student, Scan, MealType, CafeLocation } from './types';

// Initial Mock Data
const INITIAL_STUDENTS: Student[] = [
  {
    id: '1',
    fullName: 'Abebe Bikila',
    idNumber: 'DTU/1001/14',
    department: 'Computer Science',
    email: 'abebe.b@dtu.edu.et',
    assignedCafe: CafeLocation.CAFE_A,
    photoUrl: 'https://picsum.photos/seed/abebe/200',
    qrCodeData: 'DTU-1'
  },
  {
    id: '2',
    fullName: 'Mulugeta Tesfaye',
    idNumber: 'DTU/1002/14',
    department: 'Electrical Engineering',
    email: 'mulugeta.t@dtu.edu.et',
    assignedCafe: CafeLocation.CAFE_B,
    photoUrl: 'https://picsum.photos/seed/mulu/200',
    qrCodeData: 'DTU-2'
  }
];

class MockDatabase {
  private students: Student[] = [];
  private scans: Scan[] = [];

  constructor() {
    const savedStudents = localStorage.getItem('dtu_students');
    const savedScans = localStorage.getItem('dtu_scans');
    
    this.students = savedStudents ? JSON.parse(savedStudents) : INITIAL_STUDENTS;
    this.scans = savedScans ? JSON.parse(savedScans) : [];
  }

  private save() {
    localStorage.setItem('dtu_students', JSON.stringify(this.students));
    localStorage.setItem('dtu_scans', JSON.stringify(this.scans));
  }

  getStudents() { return this.students; }

  addStudent(student: Omit<Student, 'id' | 'qrCodeData'>) {
    const newId = Math.random().toString(36).substr(2, 9);
    const newStudent: Student = {
      ...student,
      id: newId,
      qrCodeData: `DTU-${newId}`
    };
    this.students.push(newStudent);
    this.save();
    return newStudent;
  }

  getStudentByQR(qrData: string) {
    return this.students.find(s => s.qrCodeData === qrData);
  }

  getScansForStudent(studentId: string) {
    return this.scans
      .filter(s => s.studentId === studentId)
      .sort((a, b) => new Date(b.scanTime).getTime() - new Date(a.scanTime).getTime());
  }

  getMealTypeForTime(date: Date): MealType {
    const hours = date.getHours();
    if (hours >= 6 && hours <= 10) return MealType.BREAKFAST;
    if (hours >= 11 && hours <= 15) return MealType.LUNCH;
    if (hours >= 17 && hours <= 21) return MealType.DINNER;
    return MealType.NONE;
  }

  recordScan(studentId: string, location: CafeLocation) {
    const now = new Date();
    const meal = this.getMealTypeForTime(now);
    const student = this.students.find(s => s.id === studentId);

    if (!student) throw new Error('Student not found');
    if (meal === MealType.NONE) throw new Error('Not currently meal time');
    if (student.assignedCafe !== location) throw new Error(`Wrong Cafe! Student is assigned to ${student.assignedCafe}`);

    // Check for double scan today
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const alreadyScanned = this.scans.some(s => 
      s.studentId === studentId && 
      s.mealType === meal && 
      new Date(s.scanTime).getTime() >= startOfDay
    );

    if (alreadyScanned) throw new Error(`Already ate ${meal} today!`);

    const scan: Scan = {
      id: Math.random().toString(36).substr(2, 9),
      studentId,
      mealType: meal,
      scanTime: now.toISOString(),
      cafeLocation: location
    };

    this.scans.push(scan);
    this.save();
    return { scan, student };
  }

  getStats() {
    const now = new Date();
    const meal = this.getMealTypeForTime(now);
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    
    const todayScans = this.scans.filter(s => 
      s.mealType === meal && 
      new Date(s.scanTime).getTime() >= startOfDay
    );

    return {
      total: this.students.length,
      ate: todayScans.length,
      remaining: this.students.length - todayScans.length,
      currentMeal: meal
    };
  }
}

export const db = new MockDatabase();
