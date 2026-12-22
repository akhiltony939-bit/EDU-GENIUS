import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Lock, Shield, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

type AuthMode = 'student-login' | 'student-register' | 'admin-login' | 'admin-setup';

interface AdminStatus {
  adminExists: boolean;
  envPasswordConfigured: boolean;
  needsBootstrap: boolean;
}

export function AuthPage() {
  const { login, register, bootstrapAdmin, loginDemoStudent } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('student-login');
  const [adminStatus, setAdminStatus] = useState<AdminStatus | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [semester, setSemester] = useState('Semester 6');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    apiRequest<AdminStatus>('/api/auth/admin-status')
      .then(setAdminStatus)
      .catch(() => {});
  }, []);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setNotice('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (mode === 'student-login') {
        const user = await login(email, password, 'student');
        navigate(user.role === 'admin' ? '/admin' : '/dashboard');
      } else if (mode === 'student-register') {
        await register({ name, email, password, department, semester });
        navigate('/dashboard');
      } else if (mode === 'admin-login') {
        await login(email, password, 'admin');
        navigate('/admin');
      } else if (mode === 'admin-setup') {
        await bootstrapAdmin({ name, email, password });
        navigate('/admin');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoStudent = async () => {
    setError('');
    setLoading(true);
    try {
      await loginDemoStudent();
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo student session.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07111F] text-[#F8FAFC] flex flex-col">
      <header className="h-16 px-6 max-w-7xl mx-auto w-full flex items-center justify-between border-b border-slate-800/70">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
        <span className="font-display text-lg font-bold tracking-tight">EDU GENIUS</span>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-2xl bg-[#0D1B2A] border border-slate-800 p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">
              {mode === 'student-login' && 'Student Sign In'}
              {mode === 'student-register' && 'Create Student Account'}
              {mode === 'admin-login' && 'Administrator Sign In'}
              {mode === 'admin-setup' && 'Initial Administrator Setup'}
            </h1>
            <p className="text-sm text-[#94A3B8] mt-1">
              {mode === 'student-login' && 'Access your courses, assessments, and AI study tools.'}
              {mode === 'student-register' && 'Start tracking progress and receiving adaptive recommendations.'}
              {mode === 'admin-login' && 'Restricted console for managing courses, quizzes, and students.'}
              {mode === 'admin-setup' && 'Claim the one-time administrator account. This form locks permanently after setup.'}
            </p>
          </div>

          {/* Segmented mode selector */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#07111F] border border-slate-800 mb-6">
            <button
              type="button"
              onClick={() => switchMode('student-login')}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'student-login' ? 'bg-[#2563EB] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => switchMode('student-register')}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'student-register' ? 'bg-[#2563EB] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() =>
                switchMode(adminStatus?.needsBootstrap ? 'admin-setup' : 'admin-login')
              }
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'admin-login' || mode === 'admin-setup'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Admin
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-300 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {mode === 'admin-setup' && (
            <div className="mb-5 p-3.5 rounded-lg bg-[#11243A] border border-[#38BDF8]/30 text-xs text-[#94A3B8] flex items-start gap-2.5 leading-relaxed">
              <Shield className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
              <span>
                No administrator exists yet. Create your private admin email and password (min 8
                characters). Once claimed, no one else can use this setup screen.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {(mode === 'student-register' || mode === 'admin-setup') && (
              <div>
                <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#07111F] border border-slate-700/80 text-[#F8FAFC] placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode.startsWith('admin') ? 'admin@college.edu' : 'student@college.edu'}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#07111F] border border-slate-700/80 text-[#F8FAFC] placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Password</label>
              <input
                type="password"
                required
                minLength={mode === 'student-register' || mode === 'admin-setup' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === 'student-register' || mode === 'admin-setup'
                    ? 'At least 8 characters'
                    : 'Enter password'
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#07111F] border border-slate-700/80 text-[#F8FAFC] placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
              />
            </div>

            {mode === 'student-register' && (
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                    Department
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#07111F] border border-slate-700/80 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Semester</label>
                  <input
                    type="text"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#07111F] border border-slate-700/80 text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-500 rounded-lg transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              {loading
                ? 'Please wait…'
                : mode === 'student-login'
                ? 'Sign In as Student'
                : mode === 'student-register'
                ? 'Create Student Account'
                : mode === 'admin-setup'
                ? 'Claim Admin Account'
                : 'Sign In as Administrator'}
            </button>
          </form>

          {mode === 'admin-login' && adminStatus?.needsBootstrap && (
            <button
              type="button"
              onClick={() => switchMode('admin-setup')}
              className="mt-4 w-full text-xs text-[#38BDF8] hover:underline cursor-pointer"
            >
              Need to create the first administrator? Open Initial Setup
            </button>
          )}

          {mode === 'student-login' && (
            <div className="mt-6 pt-5 border-t border-slate-800 space-y-3">
              <div className="text-xs text-[#94A3B8] text-center">
                Exhibition preview · Clearly labeled sample student account
              </div>
              <button
                type="button"
                onClick={handleDemoStudent}
                disabled={loading}
                className="w-full py-2.5 px-4 text-sm font-medium text-[#F8FAFC] bg-[#11243A] hover:bg-[#1E3A5F] border border-slate-700/80 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <UserCheck className="w-4 h-4 text-[#38BDF8]" />
                Explore as Demo Student (Ananya Sharma)
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
