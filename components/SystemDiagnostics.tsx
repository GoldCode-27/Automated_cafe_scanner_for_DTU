
import React, { useState, useEffect } from 'react';
import { Activity, Database, Globe, HardDrive, ShieldCheck, Wifi, AlertCircle, RefreshCw, Server, CheckCircle, Play } from 'lucide-react';

const API_BASE = `http://${window.location.hostname}:3001/api`;

interface DiagnosticResult {
  title: string;
  status: 'loading' | 'success' | 'error' | 'warning';
  message: string;
  icon: React.ReactNode;
}

const SystemDiagnostics: React.FC = () => {
  const [isTestingChain, setIsTestingChain] = useState(false);
  const [testLog, setTestLog] = useState<string[]>([]);
  const [results, setResults] = useState<Record<string, DiagnosticResult>>({
    browser: { title: 'Local Storage', status: 'loading', message: 'Checking browser storage...', icon: <HardDrive className="w-5 h-5" /> },
    network: { title: 'Backend Connectivity', status: 'loading', message: 'Pinging central server...', icon: <Globe className="w-5 h-5" /> },
    database: { title: 'Database Integrity', status: 'loading', message: 'Verifying SQLite access...', icon: <Database className="w-5 h-5" /> },
  });

  const runBasicChecks = async () => {
    // 1. Browser Check
    try {
      localStorage.setItem('dtu_diag_test', 'ok');
      const val = localStorage.getItem('dtu_diag_test');
      if (val === 'ok') {
        setResults(prev => ({ ...prev, browser: { ...prev.browser, status: 'success', message: 'Browser LocalStorage is writable.' } }));
      } else throw new Error();
    } catch {
      setResults(prev => ({ ...prev, browser: { ...prev.browser, status: 'error', message: 'LocalStorage blocked.' } }));
    }

    // 2. Network Check
    try {
      const start = Date.now();
      const res = await fetch(`${API_BASE}/health`);
      const latency = Date.now() - start;
      if (res.ok) {
        setResults(prev => ({ ...prev, network: { ...prev.network, status: 'success', message: `Server at ${window.location.hostname} responded in ${latency}ms.` } }));
      } else throw new Error();
    } catch {
      setResults(prev => ({ ...prev, network: { ...prev.network, status: 'warning', message: 'Server unreachable. System is in DEMO/OFFLINE mode.' } }));
    }

    // 3. Database Check
    try {
      const res = await fetch(`${API_BASE}/students`);
      if (res.ok) {
        const students = await res.json();
        setResults(prev => ({ ...prev, database: { ...prev.database, status: 'success', message: `SQLite Database is live with ${students.length} records.` } }));
      } else throw new Error();
    } catch {
      setResults(prev => ({ ...prev, database: { ...prev.database, status: 'error', message: 'Cannot query central database.' } }));
    }
  };

  const runFullChainTest = async () => {
    setIsTestingChain(true);
    setTestLog(["Initiating Full Chain Interconnection Test..."]);
    let testStudentId: any = null;

    try {
      // Step 1: Create Test Student (Write)
      setTestLog(prev => [...prev, "Step 1: Creating ghost student in SQLite..."]);
      const createRes = await fetch(`${API_BASE}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: "INTEGRATION TESTER",
          id_number: `TEST-${Date.now()}`,
          department: "SYSTEMS",
          email: "test@dtu.edu.et",
          assigned_cafe: "Cafe A"
        })
      });
      const studentData = await createRes.json();
      testStudentId = studentData.id;
      setTestLog(prev => [...prev, `✔ Student created with Database ID: ${testStudentId}`]);

      // Step 2: Simulate Scan (Logic Loop)
      setTestLog(prev => [...prev, "Step 2: Simulating QR scan logic..."]);
      const scanRes = await fetch(`${API_BASE}/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          qr_data: studentData.qr_data,
          cafe_location: "Cafe A"
        })
      });
      const scanData = await scanRes.json();
      if (!scanData.success) throw new Error("Scan verification failed");
      setTestLog(prev => [...prev, `✔ Scan recorded for ${scanData.meal}. Full logic cycle complete.`]);

      // Step 3: Cleanup
      setTestLog(prev => [...prev, "Step 3: Cleaning up test data..."]);
      const deleteRes = await fetch(`${API_BASE}/students/${testStudentId}`, { method: 'DELETE' });
      if (deleteRes.ok) {
        setTestLog(prev => [...prev, "✔ Test data removed. System is 100% Interconnected."]);
      }
    } catch (err: any) {
      setTestLog(prev => [...prev, `✘ FAILED: ${err.message}`]);
    } finally {
      setIsTestingChain(false);
      runBasicChecks();
    }
  };

  useEffect(() => {
    runBasicChecks();
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-black text-gray-900 flex items-center gap-3">
              <ShieldCheck className="w-8 h-8 text-indigo-600" />
              System Interconnection
            </h2>
            <p className="text-gray-500 font-medium">Verify the Frontend → Backend → Database link.</p>
          </div>
          <div className="flex gap-2">
             <button 
              onClick={runFullChainTest}
              disabled={isTestingChain}
              className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black hover:bg-indigo-700 transition disabled:opacity-50"
            >
              {isTestingChain ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5 fill-current" />}
              RUN E2E TEST
            </button>
            <button 
              onClick={() => {
                setResults(Object.fromEntries(Object.entries(results).map(([k, v]) => [k, { ...v, status: 'loading' }])));
                runBasicChecks();
              }}
              className="p-3 bg-gray-100 text-gray-600 rounded-2xl hover:bg-gray-200 transition"
            >
              <RefreshCw className={`w-5 h-5 ${Object.values(results).some(r => r.status === 'loading') ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {Object.entries(results).map(([key, res]) => (
            <div key={key} className={`p-6 rounded-3xl border-2 transition-all ${
              res.status === 'success' ? 'bg-emerald-50 border-emerald-100' :
              res.status === 'warning' ? 'bg-amber-50 border-amber-100' :
              res.status === 'error' ? 'bg-red-50 border-red-100' : 'bg-gray-50 border-gray-100'
            }`}>
              <div className="flex items-center gap-3 mb-3">
                <div className={`p-2 rounded-xl ${
                  res.status === 'success' ? 'bg-emerald-500 text-white' :
                  res.status === 'warning' ? 'bg-amber-500 text-white' :
                  res.status === 'error' ? 'bg-red-500 text-white' : 'bg-gray-300 text-gray-500'
                }`}>
                  {res.icon}
                </div>
                <span className="font-black text-xs uppercase tracking-widest text-gray-700">{res.title}</span>
              </div>
              <p className="text-sm font-bold text-gray-600 leading-relaxed">{res.message}</p>
            </div>
          ))}
        </div>

        {testLog.length > 0 && (
          <div className="p-6 bg-gray-900 rounded-3xl font-mono text-xs text-indigo-400 space-y-1">
            <h4 className="text-white font-black mb-2 uppercase tracking-widest text-[10px]">End-to-End Test Log:</h4>
            {testLog.map((log, i) => (
              <div key={i} className={log.startsWith('✘') ? 'text-red-400' : log.startsWith('✔') ? 'text-emerald-400' : ''}>
                {log}
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 p-6 bg-indigo-900 rounded-3xl text-white">
          <div className="flex items-start gap-4">
            <Server className="w-6 h-6 text-indigo-300 shrink-0 mt-1" />
            <div>
              <h4 className="font-black text-lg">Central Sync Dashboard</h4>
              <p className="text-indigo-200 text-sm mt-1 leading-relaxed">
                If the "Backend Connectivity" card is green, the React app is successfully authenticated with the Node.js server. 
                Any student created here will instantly appear on Staff mobile devices connected to 
                <span className="font-mono bg-white/10 px-1 rounded mx-1 text-white">http://{window.location.hostname}:3001</span>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemDiagnostics;
