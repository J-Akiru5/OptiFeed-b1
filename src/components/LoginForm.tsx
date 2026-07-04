import { useState, FormEvent } from "react";
import { KeyRound, ShieldAlert, CheckCircle, ArrowLeft } from "lucide-react";

interface LoginFormProps {
  onLoginSuccess: () => void;
  onBackToLanding: () => void;
}

export default function LoginForm({ onLoginSuccess, onBackToLanding }: LoginFormProps) {
  const [farmId, setFarmId] = useState("ILO-POND-01");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!farmId.trim()) {
      setError("Please enter your registered Farm ID.");
      return;
    }

    if (pin.length < 4 || pin.length > 6) {
      setError("PIN must be between 4 and 6 digits long.");
      return;
    }

    setIsLoading(true);

    // Simulate standard checking
    setTimeout(() => {
      // Prototype rule: Valid PIN is 1234
      if (pin === "1234" || pin === "123456") {
        setIsSuccess(true);
        setIsLoading(false);
        setTimeout(() => {
          onLoginSuccess();
        }, 800);
      } else {
        setIsLoading(false);
        setError("Invalid PIN code. Please use prototype default PIN: 1234");
      }
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-[#F4F7F6] text-[#0A3D62] font-sans flex flex-col justify-between selection:bg-[#E85A2A] selection:text-white">
      {/* Header */}
      <header className="py-4 px-6 md:px-12 bg-white border-b border-gray-200 flex items-center justify-between shadow-sm shrink-0">
        <button
          onClick={onBackToLanding}
          className="text-[#3D5568] hover:text-[#0A3D62] flex items-center gap-1.5 font-bold text-sm transition-all"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </button>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-[#0A3D62] flex items-center justify-center text-white font-black text-sm">
            O
          </div>
          <span className="font-sans font-black text-base tracking-tight text-[#0A3D62]">
            OptiFeed
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 md:py-16">
        <div className="w-full max-w-md bg-white rounded-3xl border border-gray-200 shadow-xl overflow-hidden flex flex-col">
          
          {/* Top Banner */}
          <div className="bg-[#0A3D62] text-white p-6 md:p-8 text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full translate-x-8 -translate-y-8"></div>
            <KeyRound className="w-10 h-10 mx-auto text-[#E85A2A] mb-3" />
            <h2 className="text-xl md:text-2xl font-sans font-black tracking-tight">Access Control Panel</h2>
            <p className="text-xs text-blue-100 mt-1.5 uppercase tracking-widest font-mono">
              Secure ESP32 Node Auth
            </p>
          </div>

          {/* Form Area */}
          <form onSubmit={handleSubmit} className="p-6 md:p-8 flex-1 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              {/* Farm ID input */}
              <div className="space-y-1.5">
                <label className="block text-xs uppercase font-extrabold tracking-wider text-[#3D5568]">
                  Registered Farm ID
                </label>
                <input
                  type="text"
                  value={farmId}
                  onChange={(e) => setFarmId(e.target.value)}
                  className="w-full px-4 py-3.5 bg-[#F4F7F6] text-[#0A3D62] border border-gray-200 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#E85A2A] transition-all"
                  placeholder="e.g. ILO-POND-01"
                />
              </div>

              {/* PIN code input */}
              <div className="space-y-1.5">
                <label className="block text-xs uppercase font-extrabold tracking-wider text-[#3D5568]">
                  4-6 Digit Security PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                  className="w-full px-4 py-3.5 bg-[#F4F7F6] text-[#0A3D62] border border-gray-200 rounded-xl font-mono text-center text-lg tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-[#E85A2A] transition-all"
                  placeholder="••••"
                  autoFocus
                />
                <span className="block text-[11px] text-center text-[#3D5568] font-mono">
                  Prototype Default PIN: <span className="font-extrabold text-[#0A3D62]">1234</span>
                </span>
              </div>

              {/* Error Status Display */}
              {error && (
                <div className="bg-red-50 text-[#C42B3A] text-xs p-3 rounded-xl border border-red-200 flex items-start gap-2 animate-shake">
                  <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-bold">Authentication Error:</span> {error}
                  </div>
                </div>
              )}

              {/* Success State */}
              {isSuccess && (
                <div className="bg-green-50 text-green-700 text-xs p-3 rounded-xl border border-green-200 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span className="font-bold">Verified. Redirecting to Dashboard...</span>
                </div>
              )}
            </div>

            {/* Login button positioned ergonomically in form or bottom mobile third */}
            <div className="mt-4 md:mt-8">
              <button
                type="submit"
                disabled={isLoading || isSuccess}
                className={`w-full bg-[#E85A2A] text-white font-sans font-extrabold text-base md:text-lg py-4 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 transform active:scale-95 ${
                  isLoading || isSuccess ? "opacity-75 cursor-not-allowed bg-gray-400" : "hover:bg-[#d04a1f] hover:shadow-lg"
                }`}
                id="btn-login-submit"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin"></span>
                    Authorizing Controller...
                  </span>
                ) : isSuccess ? (
                  "Connection Established!"
                ) : (
                  "Log In to Controller"
                )}
              </button>
            </div>
          </form>
        </div>
      </main>

      {/* Footer Info */}
      <footer className="py-4 px-6 text-center text-xs text-[#3D5568] bg-white border-t border-gray-150 shrink-0">
        ESP32 Device Auth Node • Firmware v1.4.2 • Western Visayas Catfish Operations
      </footer>
    </div>
  );
}
