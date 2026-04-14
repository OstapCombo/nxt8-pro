import { useAuth } from '../context/AuthContext';
import { useState } from 'react';

export default function LoginPage() {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(email, password, fullName);
      }
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') setError(detail);
      else if (Array.isArray(detail)) setError(detail.map(e => e.msg || JSON.stringify(e)).join(' '));
      else setError('Something went wrong');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a0a0a' }}>
      <div className="w-full max-w-md px-6">
        {/* Logo */}
        <div className="text-center mb-10 fade-in-up">
          <div className="flex items-center justify-center gap-3 mb-3">
            <span className="text-3xl font-bold tracking-tight text-white mono">NXT8</span>
            <span className="text-xs px-2 py-0.5 rounded bg-[#1a1a1a] border border-[#333] text-[#888] mono">.pro</span>
          </div>
          <p className="text-sm text-[#555]">AI ecosystem for business growth</p>
        </div>

        {/* Form Card */}
        <div className="glass-card p-8 fade-in-up" style={{ animationDelay: '0.1s' }}>
          <div className="flex gap-1 mb-6 p-1 rounded-md" style={{ background: '#1a1a1a' }}>
            <button
              data-testid="login-tab"
              onClick={() => { setIsLogin(true); setError(''); }}
              className={`flex-1 py-2 text-sm rounded transition-all mono ${isLogin ? 'bg-[#222] text-white' : 'text-[#555] hover:text-[#888]'}`}
            >
              Sign In
            </button>
            <button
              data-testid="register-tab"
              onClick={() => { setIsLogin(false); setError(''); }}
              className={`flex-1 py-2 text-sm rounded transition-all mono ${!isLogin ? 'bg-[#222] text-white' : 'text-[#555] hover:text-[#888]'}`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-xs text-[#555] mb-1.5 mono">// full_name</label>
                <input
                  data-testid="register-name-input"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-3 rounded-md bg-[#1a1a1a] border border-[#222] text-white text-sm focus:border-[#22c55e] focus:outline-none transition-colors"
                  placeholder="John Smith"
                  required={!isLogin}
                />
              </div>
            )}
            <div>
              <label className="block text-xs text-[#555] mb-1.5 mono">// email</label>
              <input
                data-testid="login-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-md bg-[#1a1a1a] border border-[#222] text-white text-sm focus:border-[#22c55e] focus:outline-none transition-colors"
                placeholder="name@company.com"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-[#555] mb-1.5 mono">// password</label>
              <input
                data-testid="login-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-md bg-[#1a1a1a] border border-[#222] text-white text-sm focus:border-[#22c55e] focus:outline-none transition-colors"
                placeholder="********"
                required
              />
            </div>

            {error && <p data-testid="auth-error" className="text-xs text-red-500 mono">{error}</p>}

            <button
              data-testid="auth-submit-button"
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-md bg-[#22c55e] text-black text-sm font-semibold hover:bg-[#16a34a] transition-colors disabled:opacity-50 btn-glow"
            >
              {loading ? '...' : isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-[#333] mt-8 mono">NXT8.pro v2.0 — AI-powered business growth</p>
      </div>
    </div>
  );
}
