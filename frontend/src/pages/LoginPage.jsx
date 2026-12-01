import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Wrench,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedPortal, setSelectedPortal] = useState(''); // 'admin' | 'user' | ''
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(user.role === 'admin' ? '/admin' : '/user');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email/user ID or password');
    } finally {
      setLoading(false);
    }
  };

  const selectPortal = (portal, demoEmail, demoPassword) => {
    setSelectedPortal(portal);
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="min-h-screen relative bg-[#f3f6fb] flex items-center justify-center p-4 sm:p-6 overflow-hidden">

      {/* Centered Clean Login Card */}
      <div className="relative z-10 w-full max-w-[440px] mx-auto bg-white/95 backdrop-blur-xl rounded-[28px] shadow-[0_24px_70px_-15px_rgba(15,41,74,0.16)] ring-1 ring-slate-200/80 overflow-hidden">
        {/* Top Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#0f294a] via-[#1e3a8a] to-teal-500" />

        <div className="p-8 sm:p-9">
          {/* Brand Header */}
          <div className="flex flex-col items-center text-center pb-6 mb-6 border-b border-slate-100">
            <img
              src="/lumos-logo.png"
              alt="LUMOS Building Automation Pvt. Ltd."
              className="h-14 w-auto object-contain"
            />
          </div>

          {/* Unique Modern Portal Selector */}
          <div className="mb-6">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.16em] text-center mb-3">
              Choose Workspace
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => selectPortal('admin', 'keval@smartview.com', 'keval@123')}
                className={`group relative overflow-hidden flex items-center gap-3 text-left px-3.5 py-3.5 rounded-2xl transition-all duration-300 ${
                  selectedPortal === 'admin'
                    ? 'bg-white text-slate-900 shadow-lg shadow-slate-200/80 -translate-y-0.5'
                    : 'bg-slate-50/90 text-slate-900 hover:bg-white hover:shadow-lg hover:shadow-slate-200/70 hover:-translate-y-0.5'
                }`}
              >
                <div
                  className={`relative z-10 w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 ${
                    selectedPortal === 'admin'
                      ? 'bg-[#0f294a] text-white shadow-sm'
                      : 'bg-white text-[#0f294a] shadow-sm ring-1 ring-slate-200/70 group-hover:bg-[#0f294a] group-hover:text-white group-hover:ring-[#0f294a]'
                  }`}
                >
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="relative z-10 min-w-0">
                  <p className="text-xs font-bold tracking-tight leading-tight text-slate-900 truncate">
                    Admin Portal
                  </p>
                  <p className="text-[11px] mt-0.5 leading-tight text-slate-500 truncate">
                    Reports &amp; Team
                  </p>
                </div>
                <span
                  className={`absolute bottom-0 left-1/2 -translate-x-1/2 h-1 rounded-t-full bg-[#0f294a] transition-all duration-300 ${
                    selectedPortal === 'admin' ? 'w-14' : 'w-0 group-hover:w-10'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => selectPortal('user', 'prasanjit@smartview.com', 'prasanjit@123')}
                className={`group relative overflow-hidden flex items-center gap-3 text-left px-3.5 py-3.5 rounded-2xl transition-all duration-300 ${
                  selectedPortal === 'user'
                    ? 'bg-white text-slate-900 shadow-lg shadow-slate-200/80 -translate-y-0.5'
                    : 'bg-slate-50/90 text-slate-900 hover:bg-white hover:shadow-lg hover:shadow-slate-200/70 hover:-translate-y-0.5'
                }`}
              >
                <div
                  className={`relative z-10 w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 ${
                    selectedPortal === 'user'
                      ? 'bg-[#0f294a] text-white shadow-sm'
                      : 'bg-white text-[#0f294a] shadow-sm ring-1 ring-slate-200/70 group-hover:bg-[#0f294a] group-hover:text-white group-hover:ring-[#0f294a]'
                  }`}
                >
                  <Wrench className="w-5 h-5" />
                </div>
                <div className="relative z-10 min-w-0">
                  <p className="text-xs font-bold tracking-tight leading-tight text-slate-900 truncate">
                    User Portal
                  </p>
                  <p className="text-[11px] mt-0.5 leading-tight text-slate-500 truncate">
                    Site &amp; Call Entry
                  </p>
                </div>
                <span
                  className={`absolute bottom-0 left-1/2 -translate-x-1/2 h-1 rounded-t-full bg-[#0f294a] transition-all duration-300 ${
                    selectedPortal === 'user' ? 'w-14' : 'w-0 group-hover:w-10'
                  }`}
                />
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-4 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email / User ID
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email or ID"
                  className="w-full text-sm bg-slate-50/80 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 focus:bg-white focus:border-[#1e3a8a] focus:outline-none focus:ring-4 focus:ring-[#1e3a8a]/10 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-sm bg-slate-50/80 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 focus:bg-white focus:border-[#1e3a8a] focus:outline-none focus:ring-4 focus:ring-[#1e3a8a]/10 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#0f294a] via-[#172554] to-[#1e3a8a] hover:opacity-95 disabled:opacity-60 text-white font-semibold text-sm py-3 rounded-xl transition-all shadow-lg shadow-blue-950/25 mt-2"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
