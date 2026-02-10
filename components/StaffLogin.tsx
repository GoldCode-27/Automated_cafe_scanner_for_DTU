
import React, { useState } from 'react';
import { ShieldCheck, MapPin, User, Lock, AlertCircle } from 'lucide-react';
import { UserRole, CafeLocation } from '../types';

interface StaffLoginProps {
  onLogin: (user: { username: string; role: UserRole; cafe?: CafeLocation }) => void;
}

const StaffLogin: React.FC<StaffLoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.STAFF);
  const [cafe, setCafe] = useState<CafeLocation>(CafeLocation.CAFE_A);
  const isSecure = typeof window !== 'undefined' ? window.isSecureContext : true;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Simplified login for demo
    if (username === 'admin' && password === 'admin') {
      onLogin({ username: 'admin', role: UserRole.ADMIN });
    } else if (password === '1234') {
      onLogin({ username, role: UserRole.STAFF, cafe });
    } else {
      alert('Invalid credentials. Hint: use admin/admin or staff/1234');
    }
  };

  return (
    <div className="max-w-md mx-auto mt-12">
      <div className="bg-white p-8 rounded-2xl shadow-xl border border-gray-100">
        <div className="text-center mb-8">
          <div className="bg-indigo-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-white">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold">University Meal Portal</h2>
          <p className="text-gray-500">Secure Offline Access System</p>
        </div>

        {!isSecure && (
          <div className="mb-6 bg-amber-50 p-4 rounded-xl border border-amber-200 text-amber-800 flex gap-3 items-start">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-bold">Camera Access Warning</p>
              <p className="mt-1 opacity-90">Mobile browsers block camera access on HTTP.</p>
              <ul className="list-disc pl-4 mt-1 space-y-1">
                <li><strong>Android:</strong> Use Firefox OR open <code>chrome://flags</code> and enable "Insecure origins treated as secure" for this IP.</li>
                <li><strong>iOS:</strong> Requires HTTPS. You must use a tunnel (like ngrok) or enable SSL in Vite.</li>
              </ul>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role Type</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole(UserRole.STAFF)}
                className={`py-2 rounded-lg border text-sm font-bold ${role === UserRole.STAFF ? 'bg-indigo-50 border-indigo-600 text-indigo-700' : 'bg-gray-50 border-gray-200 text-gray-500'}`}
              >
                Staff
              </button>
              <button
                type="button"
                onClick={() => setRole(UserRole.ADMIN)}
                className={`py-2 rounded-lg border text-sm font-bold ${role === UserRole.ADMIN ? 'bg-indigo-50 border-indigo-600 text-indigo-700' : 'bg-gray-50 border-gray-200 text-gray-500'}`}
              >
                Admin
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
              <User className="w-4 h-4" /> Username
            </label>
            <input 
              type="text" required
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition"
              placeholder="Enter your ID or name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
              <Lock className="w-4 h-4" /> Password
            </label>
            <input 
              type="password" required
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition"
              placeholder="••••••••"
            />
          </div>

          {role === UserRole.STAFF && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                <MapPin className="w-4 h-4" /> Assigned Location
              </label>
              <select 
                value={cafe}
                onChange={e => setCafe(e.target.value as CafeLocation)}
                className="w-full p-3 border rounded-xl bg-gray-50 font-bold"
              >
                <option value={CafeLocation.CAFE_A}>Cafe A</option>
                <option value={CafeLocation.CAFE_B}>Cafe B</option>
              </select>
            </div>
          )}

          <div className="bg-indigo-50 p-4 rounded-xl text-xs text-indigo-800 space-y-2 border border-indigo-100">
            <p className="font-black uppercase tracking-wider opacity-70">Demo Credentials</p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="block font-bold">Admin View</span>
                <span className="font-mono opacity-75">admin / admin</span>
              </div>
              <div>
                <span className="block font-bold">Scanner View</span>
                <span className="font-mono opacity-75">any / 1234</span>
              </div>
            </div>
          </div>

          <button 
            type="submit"
            className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition transform active:scale-[0.98]"
          >
            Sign In to System
          </button>
        </form>
      </div>
      
      <p className="text-center mt-6 text-sm text-gray-400">
        Debre Tabor University &copy; 2024
      </p>
    </div>
  );
};

export default StaffLogin;
