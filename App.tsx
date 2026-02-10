
import React, { useState } from 'react';
/* Removed problematic react-router-dom imports */
import { Utensils } from 'lucide-react';
import AdminDashboard from './components/AdminDashboard';
import StaffScanner from './components/StaffScanner';
import StaffLogin from './components/StaffLogin';
import { CafeLocation, UserRole } from './types';

// Simple Auth State Management
const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<{ username: string; role: UserRole; cafe?: CafeLocation } | null>(() => {
    const saved = sessionStorage.getItem('dtu_user');
    return saved ? JSON.parse(saved) : null;
  });

  const handleLogin = (user: { username: string; role: UserRole; cafe?: CafeLocation }) => {
    setCurrentUser(user);
    sessionStorage.setItem('dtu_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    sessionStorage.removeItem('dtu_user');
  };

  return (
    /* Replaced HashRouter with a simple div as routing is now handled by state */
    <div className="min-h-screen flex flex-col">
      <header className="bg-indigo-700 text-white shadow-lg p-4 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Utensils className="w-6 h-6" />
            <h1 className="text-xl font-bold tracking-tight">DTU Meal System</h1>
          </div>
          {currentUser && (
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium opacity-90 hidden sm:inline">
                {currentUser.role === UserRole.ADMIN ? 'Admin Dashboard' : `Staff - ${currentUser.cafe}`}
              </span>
              <button 
                onClick={handleLogout}
                className="text-xs bg-indigo-800 px-3 py-1 rounded hover:bg-indigo-900 transition-colors"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {/* 
          Replaced Routes/Route components with conditional rendering.
          This eliminates the dependency on react-router-dom which was causing 
          errors regarding missing exports in this environment.
        */}
        {!currentUser ? (
          <StaffLogin onLogin={handleLogin} />
        ) : currentUser.role === UserRole.ADMIN ? (
          <AdminDashboard />
        ) : (
          <StaffScanner cafe={currentUser.cafe as CafeLocation} />
        )}
      </main>
    </div>
  );
};

export default App;
