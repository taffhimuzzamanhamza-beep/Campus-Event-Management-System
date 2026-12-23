import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectForRole = (role) => {
    if (role === 'admin') return '/admin';
    if (role === 'organizer') return '/organizer';
    return '/dashboard';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(redirectForRole(user.role));
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#f4f6fa]">
      {/* Left decorative panel */}
      <div className="hidden lg:flex lg:w-[46%] relative overflow-hidden bg-gradient-to-br from-rose-950 via-rose-900 to-rose-800 p-12 flex-col items-center justify-center text-white">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-rose-400/20 blur-3xl" />

        <div className="absolute top-12 left-12 z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="font-bold text-lg leading-tight">UniEvents</div>
            <div className="text-xs text-rose-100">College Event & Registration System</div>
          </div>
        </div>

        <div className="relative z-10 max-w-md w-full">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Discover, register, and manage campus events effortlessly.
          </h1>
          <div className="mt-8 grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-white/10 backdrop-blur p-3.5 border border-white/10">
              <div className="text-xl font-bold">3 Roles</div>
              <div className="text-[11px] text-rose-100 mt-0.5">Student, Organizer, Admin</div>
            </div>
            <div className="rounded-xl bg-white/10 backdrop-blur p-3.5 border border-white/10">
              <div className="text-xl font-bold">Atomic</div>
              <div className="text-[11px] text-rose-100 mt-0.5">Zero overbooking</div>
            </div>
            <div className="rounded-xl bg-white/10 backdrop-blur p-3.5 border border-white/10">
              <div className="text-xl font-bold">Live</div>
              <div className="text-[11px] text-rose-100 mt-0.5">Seat & roster tracking</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div className="w-10 h-10 rounded-xl bg-rose-900 flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="font-bold text-slate-900">UniEvents</div>
              <div className="text-xs text-slate-500">Event Management System</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-7 sm:p-8">
            <h2 className="text-2xl font-bold text-slate-900">Sign in</h2>
            <p className="text-sm text-slate-500 mt-1">
              Access your dashboard, events, and registrations.
            </p>

            {error && (
              <div className="mt-4 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@campus.edu"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-60 transition-colors shadow-sm shadow-rose-600/20 cursor-pointer"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              New student?{' '}
              <Link to="/register" className="font-semibold text-rose-600 hover:text-rose-700">
                Create an account
              </Link>
            </p>
            <p className="mt-2.5 text-center text-xs text-slate-400">
              Organizer accounts are created by the college administrator.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
