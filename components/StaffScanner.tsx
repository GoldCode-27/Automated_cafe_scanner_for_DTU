
import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { CheckCircle2, XCircle, Camera, Loader2, RefreshCw, FlipHorizontal, AlertTriangle } from 'lucide-react';
import { db } from '../mockDb';
import { Student, CafeLocation } from '../types';

interface StaffScannerProps {
  cafe: CafeLocation;
}

const StaffScanner: React.FC<StaffScannerProps> = ({ cafe }) => {
  const [lastScan, setLastScan] = useState<{ student: Student; status: 'success' | 'error'; message: string } | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showFlash, setShowFlash] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [currentFacingMode, setCurrentFacingMode] = useState<"environment" | "user">("environment");
  const scannerRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    // Check for multiple cameras on mount
    Html5Qrcode.getCameras().then(devices => {
      if (devices && devices.length > 1) {
        setHasMultipleCameras(true);
      }
    }).catch(() => {});

    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const triggerFlash = (status: 'success' | 'error') => {
    setShowFlash(true);
    setTimeout(() => setShowFlash(false), 200);
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current = null;
      } catch (err) {
        console.error("Error stopping scanner", err);
      }
    }
    setIsScanning(false);
  };

  const startScanner = async (facingMode: "environment" | "user" = "environment") => {
    setCameraError(null);
    setIsScanning(true);
    setLastScan(null);
    setIsProcessing(false);
    setCurrentFacingMode(facingMode);
    
    // Small delay to ensure DOM element is ready
    setTimeout(async () => {
      try {
        const html5QrCode = new Html5Qrcode("reader");
        scannerRef.current = html5QrCode;
        
        const config = { 
          fps: 15, 
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0
        };
        
        try {
          // Try preferred facing mode
          await html5QrCode.start(
            { facingMode: facingMode },
            config,
            onScanSuccess,
            () => {} // silent on failure to find QR in frame
          );
        } catch (err: any) {
          console.warn(`Failed to start with ${facingMode}, trying fallback...`, err);
          // If "environment" failed (common on laptops), try any available camera
          if (facingMode === "environment") {
            setCurrentFacingMode("user");
            await html5QrCode.start(
              { facingMode: "user" },
              config,
              onScanSuccess,
              () => {}
            );
          } else {
            throw err;
          }
        }
      } catch (err: any) {
        console.error("Camera start error:", err);
        setCameraError(err.message || "Could not access camera. Please ensure permissions are granted.");
        setIsScanning(false);
      }
    }, 150);
  };

  const onScanSuccess = (decodedText: string) => {
    if (isProcessing) return;
    setIsProcessing(true);
    
    // Visual feedback that capture happened
    setTimeout(() => {
      handleScan(decodedText);
      stopScanner().then(() => {
        setIsProcessing(false);
      });
    }, 500);
  };

  const handleScan = (qrData: string) => {
    try {
      const student = db.getStudentByQR(qrData);
      if (!student) throw new Error("Invalid QR: Student not in system");

      const { scan } = db.recordScan(student.id, cafe);
      
      triggerFlash('success');
      setLastScan({ 
        student, 
        status: 'success', 
        message: `Verified: ${scan.mealType}` 
      });

      const utterance = new SpeechSynthesisUtterance(`${student.fullName}, Success`);
      utterance.rate = 1.1;
      window.speechSynthesis.speak(utterance);
    } catch (err: any) {
      triggerFlash('error');
      setLastScan({
        student: { 
          fullName: 'Access Denied', 
          idNumber: 'ERR-SCAN', 
          department: 'Unknown', 
          email: 'N/A', 
          assignedCafe: cafe, 
          id: '0', 
          photoUrl: 'https://images.unsplash.com/photo-1594322436404-5a0526db4d13?w=200&h=200&fit=crop', 
          qrCodeData: '' 
        },
        status: 'error',
        message: err.message || "Verification Failed"
      });
    }
  };

  const toggleCamera = async () => {
    await stopScanner();
    const nextMode = currentFacingMode === "environment" ? "user" : "environment";
    startScanner(nextMode);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 flex flex-col items-center relative p-2">
      {showFlash && (
        <div className={`fixed inset-0 z-[100] pointer-events-none transition-opacity duration-200 ${lastScan?.status === 'error' ? 'bg-red-500/30' : 'bg-green-500/30'}`} />
      )}

      {/* Header Info */}
      <div className="w-full bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
        <div>
          <h2 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Current Cafe</h2>
          <div className="text-2xl font-black text-indigo-700">{cafe}</div>
        </div>
        <div className="text-right">
          <h2 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Status</h2>
          <div className={`text-sm font-black flex items-center gap-1 justify-end ${isScanning ? 'text-green-500' : 'text-gray-300'}`}>
            <div className={`w-2 h-2 rounded-full ${isScanning ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`} />
            {isScanning ? 'LIVE' : 'IDLE'}
          </div>
        </div>
      </div>

      {/* Camera Viewport */}
      <div className="relative w-full max-w-md aspect-square bg-gray-900 rounded-[2.5rem] overflow-hidden shadow-2xl border-8 border-white group">
        {!isScanning && !lastScan && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-indigo-600 to-indigo-800">
            {cameraError ? (
              <div className="space-y-4">
                <div className="bg-red-500/20 p-4 rounded-2xl inline-block">
                  <AlertTriangle className="w-12 h-12 text-red-200" />
                </div>
                <h3 className="text-white font-black text-xl">Camera Error</h3>
                <p className="text-indigo-100 text-sm leading-relaxed">{cameraError}</p>
                <button 
                  onClick={() => startScanner()}
                  className="bg-white text-indigo-600 px-6 py-3 rounded-xl font-black text-sm hover:scale-105 transition-transform"
                >
                  RETRY CAMERA
                </button>
              </div>
            ) : (
              <button 
                onClick={() => startScanner()}
                className="flex flex-col items-center gap-4 transition-transform active:scale-95"
              >
                <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-md border border-white/30">
                  <Camera className="w-10 h-10 text-white" />
                </div>
                <span className="text-2xl font-black text-white uppercase tracking-tighter">Start Scanning</span>
              </button>
            )}
          </div>
        )}

        <div id="reader" className={`w-full h-full object-cover ${isScanning ? 'block' : 'hidden'}`}></div>
        
        {isScanning && hasMultipleCameras && (
          <button 
            onClick={toggleCamera}
            className="absolute top-4 right-4 z-50 p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 text-white hover:bg-white/20 transition-all"
            title="Switch Camera"
          >
            <FlipHorizontal className="w-6 h-6" />
          </button>
        )}

        {isProcessing && (
          <div className="absolute inset-0 bg-indigo-950/80 backdrop-blur-md flex flex-col items-center justify-center z-50">
            <div className="relative">
              <Loader2 className="w-20 h-20 text-indigo-400 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center text-white font-black text-xs">
                OK
              </div>
            </div>
            <p className="text-indigo-200 font-black text-sm mt-6 tracking-[0.3em] uppercase">Processing</p>
          </div>
        )}
      </div>

      {/* Result Card */}
      {lastScan && (
        <div className={`w-full rounded-[3rem] p-1 shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-8 duration-500 ${lastScan.status === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
          <div className="bg-white rounded-[2.8rem] p-6 sm:p-10">
            <div className="flex flex-col sm:flex-row items-center gap-8">
              <div className="relative shrink-0">
                <img 
                  src={lastScan.student.photoUrl} 
                  className={`w-48 h-48 rounded-[2rem] border-4 shadow-2xl object-cover ${lastScan.status === 'success' ? 'border-green-100' : 'border-red-100'}`} 
                  alt="Student"
                />
                <div className={`absolute -bottom-4 -right-4 w-16 h-16 rounded-2xl z-20 shadow-xl flex items-center justify-center text-white ${lastScan.status === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
                  {lastScan.status === 'success' ? <CheckCircle2 className="w-10 h-10" /> : <XCircle className="w-10 h-10" />}
                </div>
              </div>

              <div className="flex-1 space-y-6 w-full">
                <div className="space-y-1 text-center sm:text-left">
                  <span className={`text-[10px] font-black uppercase tracking-[0.3em] ${lastScan.status === 'success' ? 'text-green-500' : 'text-red-500'}`}>
                    Verification Result
                  </span>
                  <h3 className="text-3xl font-black text-gray-900 leading-tight">{lastScan.student.fullName}</h3>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-2">
                    <span className="bg-gray-100 text-gray-500 px-3 py-1 rounded-full text-[10px] font-black uppercase">{lastScan.student.idNumber}</span>
                    <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-[10px] font-black uppercase">{lastScan.student.department}</span>
                  </div>
                </div>

                <div className={`w-full py-5 px-6 rounded-2xl font-black text-2xl text-center flex items-center justify-center gap-3 ${lastScan.status === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                  {lastScan.status === 'error' && <AlertTriangle className="w-6 h-6" />}
                  {lastScan.message}
                </div>
              </div>
            </div>

            <button 
              onClick={() => { setLastScan(null); startScanner(currentFacingMode); }}
              className={`w-full mt-10 flex items-center justify-center gap-3 py-6 rounded-3xl font-black text-lg transition-all shadow-xl active:scale-95 ${lastScan.status === 'success' ? 'bg-gray-900 text-white hover:bg-black' : 'bg-red-600 text-white hover:bg-red-700'}`}
            >
              <RefreshCw className="w-6 h-6" /> READY FOR NEXT SCAN
            </button>
          </div>
        </div>
      )}

      {/* Manual Stop */}
      {isScanning && !isProcessing && (
        <button 
          onClick={stopScanner}
          className="bg-white border-2 border-gray-100 text-gray-400 px-8 py-3 rounded-2xl font-black text-xs hover:text-red-500 hover:border-red-100 transition-all uppercase tracking-widest shadow-sm"
        >
          Close Camera
        </button>
      )}
    </div>
  );
};

export default StaffScanner;
