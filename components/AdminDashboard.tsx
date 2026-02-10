
import React, { useState, useEffect } from 'react';
import { Users, UserPlus, QrCode, BarChart3, Trash2, Download, History, X, Clock, MapPin, Search, Mail, Printer } from 'lucide-react';
import QRCode from 'qrcode';
import { db } from '../mockDb';
import { Student, CafeLocation, Scan } from '../types';
import SystemDiagnostics from './SystemDiagnostics';

const ADMIN_DEPARTMENTS = [
  "Computer Science", "Electrical Engineering", "Mechanical Engineering", 
  "Civil Engineering", "Medicine", "Nursing", "Public Health", 
  "Agriculture", "Natural Sciences", "Business & Economics"
];

const AdminDashboard: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [stats, setStats] = useState(db.getStats());
  const [showAddForm, setShowAddForm] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [historyStudent, setHistoryStudent] = useState<{ student: Student; scans: Scan[] } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [newStudent, setNewStudent] = useState({
    fullName: '',
    idNumber: '',
    department: '',
    email: '',
    assignedCafe: CafeLocation.CAFE_A,
    photoUrl: 'https://picsum.photos/seed/newstudent/200'
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setStudents(db.getStudents());
    const interval = setInterval(() => setStats(db.getStats()), 5000);
    return () => clearInterval(interval);
  }, []);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!newStudent.fullName.trim()) newErrors.fullName = 'Required';
    const idRegex = /^DTU\/\d{4,}\/\d{2}$/i;
    if (!idRegex.test(newStudent.idNumber.trim())) newErrors.idNumber = 'Format: DTU/0000/00';
    if (!newStudent.email.includes('@')) newErrors.email = 'Invalid email';
    if (!newStudent.department) newErrors.department = 'Required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      db.addStudent(newStudent);
      setStudents([...db.getStudents()]);
      setStats(db.getStats());
      setShowAddForm(false);
      setNewStudent({
        fullName: '', idNumber: '', department: '', email: '',
        assignedCafe: CafeLocation.CAFE_A, photoUrl: `https://picsum.photos/seed/${Date.now()}/200`
      });
    }
  };

  /**
   * OFFLINE QR GENERATION LOGIC
   * This uses the local JS library to create the image data.
   */
  const generateAndDownloadQR = async (student: Student) => {
    try {
      // Local calculation - no internet needed
      const qrDataUrl = await QRCode.toDataURL(student.qrCodeData, {
        width: 1024,
        margin: 4,
        errorCorrectionLevel: 'H',
        color: { dark: '#000000', light: '#ffffff' }
      });

      const link = document.createElement('a');
      link.href = qrDataUrl;
      link.download = `DTU_QR_${student.idNumber.replace(/\//g, '-')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Offline QR Generation failed', err);
    }
  };

  const handleBulkGenerate = async () => {
    const confirmed = window.confirm(`Generate QRs for all ${students.length} students?`);
    if (!confirmed) return;

    setIsGenerating(true);
    for (let i = 0; i < students.length; i++) {
      await generateAndDownloadQR(students[i]);
      setGenerationProgress(Math.round(((i + 1) / students.length) * 100));
      // Small pause to prevent browser from freezing during heavy math
      await new Promise(r => setTimeout(r, 100));
    }
    setIsGenerating(false);
  };

  const filteredStudents = students.filter(s => 
    s.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.idNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-20">
      {/* LOADING OVERLAY */}
      {isGenerating && (
        <div className="fixed inset-0 bg-indigo-900/90 backdrop-blur-md z-[200] flex flex-col items-center justify-center text-white p-10">
          <QrCode className="w-20 h-20 animate-pulse mb-6 text-indigo-300" />
          <h2 className="text-3xl font-black mb-2">Generating Offline QRs</h2>
          <p className="text-indigo-200 mb-8">Processing local cryptographic matrix... {generationProgress}%</p>
          <div className="w-full max-w-md bg-white/10 h-3 rounded-full overflow-hidden">
            <div className="bg-white h-full transition-all duration-300" style={{ width: `${generationProgress}%` }} />
          </div>
        </div>
      )}

      {/* DASHBOARD STATS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 group hover:shadow-xl transition-all">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600 group-hover:scale-110 transition-transform">
              <BarChart3 className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-black text-emerald-500 bg-emerald-50 px-3 py-1 rounded-full uppercase">Live</span>
          </div>
          <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Consumption Rate</p>
          <div className="flex items-baseline gap-2 mt-1">
            <h3 className="text-4xl font-black text-gray-900">{stats.ate}</h3>
            <span className="text-gray-300 font-bold">/ {stats.total} students</span>
          </div>
        </div>
        
        <div className="bg-indigo-700 p-8 rounded-3xl shadow-indigo-200 shadow-2xl text-white">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-white/10 rounded-2xl">
              <Clock className="w-6 h-6" />
            </div>
          </div>
          <p className="text-xs font-black text-indigo-200 uppercase tracking-widest">Current Session</p>
          <h3 className="text-3xl font-black mt-1">{stats.currentMeal}</h3>
          <p className="text-xs text-indigo-100/60 mt-2 font-medium">DTU Policy: No Double Scanning</p>
        </div>

        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col justify-center">
          <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2">System Status</p>
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-emerald-500 rounded-full animate-ping" />
            <span className="font-black text-gray-700 tracking-tight">FULLY OFFLINE READY</span>
          </div>
        </div>
      </div>

      {/* ACTIONS */}
      <div className="bg-white p-4 rounded-3xl border border-gray-100 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300" />
          <input 
            type="text"
            placeholder="Search student ID or Name..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full bg-gray-50 border-2 border-transparent pl-12 pr-4 py-4 rounded-2xl focus:bg-white focus:border-indigo-600 outline-none font-bold"
          />
        </div>
        <button 
          onClick={() => setShowAddForm(true)}
          className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-indigo-700 transition active:scale-95"
        >
          <UserPlus className="w-5 h-5" /> REGISTER STUDENT
        </button>
        <button 
          onClick={handleBulkGenerate}
          className="bg-gray-900 text-white px-8 py-4 rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-black transition active:scale-95"
        >
          <QrCode className="w-5 h-5" /> BULK EXPORT QRS
        </button>
      </div>

      {/* ADD STUDENT FORM MODAL */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[150] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl p-10 animate-in zoom-in-95 duration-300">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h3 className="text-3xl font-black text-gray-900">Student Entry</h3>
                <p className="text-gray-400 font-bold">New records sync locally automatically</p>
              </div>
              <button onClick={() => setShowAddForm(false)} className="p-4 bg-gray-100 rounded-full hover:bg-gray-200 transition">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleAddStudent} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Full Name</label>
                <input 
                  type="text" required
                  value={newStudent.fullName}
                  onChange={e => setNewStudent({...newStudent, fullName: e.target.value})}
                  className="w-full bg-gray-50 border-2 border-transparent p-4 rounded-2xl focus:bg-white focus:border-indigo-600 outline-none font-bold"
                  placeholder="Kassa Tessema"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">ID Number</label>
                <input 
                  type="text" required
                  value={newStudent.idNumber}
                  onChange={e => setNewStudent({...newStudent, idNumber: e.target.value})}
                  className="w-full bg-gray-50 border-2 border-transparent p-4 rounded-2xl focus:bg-white focus:border-indigo-600 outline-none font-bold"
                  placeholder="DTU/1234/14"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Department</label>
                <input 
                  type="text" required list="depts"
                  value={newStudent.department}
                  onChange={e => setNewStudent({...newStudent, department: e.target.value})}
                  className="w-full bg-gray-50 border-2 border-transparent p-4 rounded-2xl focus:bg-white focus:border-indigo-600 outline-none font-bold"
                />
                <datalist id="depts">
                  {ADMIN_DEPARTMENTS.map(d => <option key={d} value={d} />)}
                </datalist>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Meal Assignment</label>
                <select 
                  value={newStudent.assignedCafe}
                  onChange={e => setNewStudent({...newStudent, assignedCafe: e.target.value as CafeLocation})}
                  className="w-full bg-gray-50 border-2 border-transparent p-4 rounded-2xl focus:bg-white focus:border-indigo-600 outline-none font-black"
                >
                  <option value={CafeLocation.CAFE_A}>Cafe A (Main)</option>
                  <option value={CafeLocation.CAFE_B}>Cafe B (Technology)</option>
                </select>
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Email Address</label>
                <input 
                  type="email" required
                  value={newStudent.email}
                  onChange={e => setNewStudent({...newStudent, email: e.target.value})}
                  className="w-full bg-gray-50 border-2 border-transparent p-4 rounded-2xl focus:bg-white focus:border-indigo-600 outline-none font-bold"
                  placeholder="student@dtu.edu.et"
                />
              </div>
              <button type="submit" className="md:col-span-2 bg-indigo-600 text-white py-5 rounded-2xl font-black text-xl shadow-2xl shadow-indigo-200 hover:bg-indigo-700 transition mt-4">
                CONFIRM REGISTRATION
              </button>
            </form>
          </div>
        </div>
      )}

      {/* STUDENT TABLE */}
      <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50/50 border-b">
              <tr>
                <th className="px-10 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Student Profile</th>
                <th className="px-10 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Department</th>
                <th className="px-10 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Assigned Cafe</th>
                <th className="px-10 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredStudents.map(student => (
                <tr key={student.id} className="hover:bg-indigo-50/20 transition-all group">
                  <td className="px-10 py-6">
                    <div className="flex items-center gap-5">
                      <div className="relative shrink-0">
                        <img src={student.photoUrl} className="w-16 h-16 rounded-2xl border-4 border-white shadow-md object-cover" alt="" />
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-2 border-white shadow-sm" title="Active Account" />
                      </div>
                      <div>
                        <span className="font-black text-gray-900 block text-lg">{student.fullName}</span>
                        <span className="text-xs font-mono font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded uppercase">{student.idNumber}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-10 py-6">
                    <span className="text-sm font-black text-indigo-600">{student.department}</span>
                    <span className="text-xs text-gray-400 block font-medium">{student.email}</span>
                  </td>
                  <td className="px-10 py-6 text-center">
                    <span className={`px-5 py-2 rounded-full text-[10px] font-black border-2 inline-block ${student.assignedCafe === CafeLocation.CAFE_A ? 'bg-blue-50 border-blue-100 text-blue-700' : 'bg-purple-50 border-purple-100 text-purple-700'}`}>
                      {student.assignedCafe.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-10 py-6 text-right">
                    <div className="flex justify-end items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => generateAndDownloadQR(student)}
                        className="p-3 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                        title="Generate QR Image"
                      >
                        <Download className="w-5 h-5" />
                      </button>
                      <button 
                        className="p-3 bg-gray-50 text-gray-400 rounded-xl hover:bg-red-50 hover:text-red-500 transition-all shadow-sm"
                        title="Archive Record"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredStudents.length === 0 && (
            <div className="py-20 text-center text-gray-400 font-black flex flex-col items-center">
              <Users className="w-16 h-16 mb-4 opacity-10" />
              NO STUDENTS MATCHING YOUR SEARCH
            </div>
          )}
        </div>
      </div>

      <SystemDiagnostics />
    </div>
  );
};

export default AdminDashboard;
