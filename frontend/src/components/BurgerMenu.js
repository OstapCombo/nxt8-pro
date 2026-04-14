import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function BurgerMenu() {
  const { user, login, register, logout } = useAuth();
  const { lang, setLang, t, SUPPORTED_LANGS } = useLang();
  const [isOpen, setIsOpen] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Registration role flow
  const [regStep, setRegStep] = useState('form'); // form | role | company | invite
  const [selectedRole, setSelectedRole] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [templates, setTemplates] = useState(null);

  const menuRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsOpen(false);
        setShowAuth(false);
        setShowLangPicker(false);
        resetRegFlow();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const resetRegFlow = () => {
    setRegStep('form');
    setSelectedRole('');
    setCompanyName('');
    setBusinessType('');
    setInviteCode('');
    setError('');
  };

  const fetchTemplates = async () => {
    if (templates) return;
    try {
      const { data } = await axios.get(`${API}/business-templates`);
      setTemplates(data);
    } catch { /* ignore */ }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      setShowAuth(false);
      setIsOpen(false);
      setEmail(''); setPassword(''); setFullName('');
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') setError(detail);
      else if (Array.isArray(detail)) setError(detail.map(d => d.msg || JSON.stringify(d)).join(' '));
      else setError('Error. Try again.');
    }
    setLoading(false);
  };

  const handleRegStep1 = (e) => {
    e.preventDefault();
    if (!email || !password || !fullName) { setError('Fill all fields'); return; }
    setError('');
    setRegStep('role');
  };

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    if (role === 'boss') {
      fetchTemplates();
      setRegStep('company');
    } else {
      setRegStep('invite');
    }
  };

  const handleFinalRegister = async () => {
    setError('');
    setLoading(true);
    try {
      const body = {
        email, password, full_name: fullName,
        role: selectedRole,
      };
      if (selectedRole === 'boss') {
        body.company_name = companyName;
        body.business_type = businessType || 'startup';
      } else if (inviteCode) {
        body.invite_code = inviteCode;
      }

      await register(body);
      setShowAuth(false);
      setIsOpen(false);
      setEmail(''); setPassword(''); setFullName('');
      resetRegFlow();
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') setError(detail);
      else if (Array.isArray(detail)) setError(detail.map(d => d.msg || JSON.stringify(d)).join(' '));
      else setError('Registration error. Try again.');
    }
    setLoading(false);
  };

  const handleLater = () => {
    setShowAuth(false);
    setIsOpen(false);
    resetRegFlow();
  };

  const templateIcons = {
    it: '{ }', manufacturing: '&#9881;', retail: '$', services: '&#9733;',
    startup: '&#9650;', finance: '&#9830;', healthcare: '+', education: '&#9733;'
  };

  return (
    <div ref={menuRef} className="fixed right-4 z-[9999]" style={{ top: 46 }}>
      {/* Burger button */}
      <button
        data-testid="burger-menu-button"
        onClick={() => { setIsOpen(!isOpen); if (!isOpen) { setShowAuth(false); setShowLangPicker(false); resetRegFlow(); } }}
        className="w-9 h-9 flex flex-col items-center justify-center gap-[6px] transition-all hover:opacity-80"
        style={{ background: 'transparent', border: 'none', outline: 'none' }}
      >
        <span className={`block w-5 h-[1px] bg-[#888] transition-all ${isOpen ? 'rotate-45 translate-y-[3.5px]' : ''}`}></span>
        <span className={`block w-5 h-[1px] bg-[#888] transition-all ${isOpen ? '-rotate-45 -translate-y-[3.5px]' : ''}`}></span>
      </button>

      {/* Dropdown — logged in */}
      {isOpen && !showAuth && !showLangPicker && (
        <div
          data-testid="burger-dropdown"
          className="absolute top-12 right-0 w-56 rounded-lg shadow-2xl overflow-hidden fade-in-up"
          style={{ background: '#111', border: '1px solid #222' }}
        >
          {user ? (
            <>
              <div className="px-4 py-3 border-b border-[#1a1a1a]">
                <p className="text-sm text-white truncate">{user.full_name || user.email}</p>
                <p className="text-[10px] text-[#555] mono mt-0.5">{user.email}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[9px] mono px-2 py-0.5 rounded" style={{
                    background: user.role === 'boss' ? 'rgba(255,107,0,0.15)' : user.role === 'manager' ? 'rgba(43,127,255,0.15)' : 'rgba(34,211,165,0.15)',
                    color: user.role === 'boss' ? '#FF6B00' : user.role === 'manager' ? '#2B7FFF' : '#22D3A5',
                    border: `0.5px solid ${user.role === 'boss' ? 'rgba(255,107,0,0.3)' : user.role === 'manager' ? 'rgba(43,127,255,0.3)' : 'rgba(34,211,165,0.3)'}`,
                  }}>{(user.role || 'employee').toUpperCase()}</span>
                  {user.company_id && <span className="text-[8px] text-[#444] mono">{t('company_label')}</span>}
                </div>
              </div>
              <button onClick={() => setShowLangPicker(true)}
                className="w-full px-4 py-2.5 text-left text-sm text-[#888] hover:text-white hover:bg-[#1a1a1a] transition-colors mono flex items-center justify-between border-b border-[#1a1a1a]">
                <span>// language</span>
                <span className="text-[10px] px-2 py-0.5 rounded" style={{ background: 'rgba(43,127,255,0.12)', color: '#2B7FFF', border: '0.5px solid rgba(43,127,255,0.3)' }}>
                  {SUPPORTED_LANGS.find(l => l.code === lang)?.flag || 'EN'}
                </span>
              </button>
              <button
                data-testid="menu-logout-button"
                onClick={() => { logout(); setIsOpen(false); }}
                className="w-full px-4 py-3 text-left text-sm text-[#888] hover:text-white hover:bg-[#1a1a1a] transition-colors mono"
              >
                {t('logout')}
              </button>
            </>
          ) : (
            <>
              <button
                data-testid="menu-login-button"
                onClick={() => { setShowAuth(true); setIsLogin(true); setError(''); resetRegFlow(); }}
                className="w-full px-4 py-3 text-left text-sm text-[#ccc] hover:text-white hover:bg-[#1a1a1a] transition-colors"
              >
                {t('sign_in')}
              </button>
              <button
                data-testid="menu-register-button"
                onClick={() => { setShowAuth(true); setIsLogin(false); setError(''); resetRegFlow(); }}
                className="w-full px-4 py-3 text-left text-sm text-[#ccc] hover:text-white hover:bg-[#1a1a1a] transition-colors border-t border-[#1a1a1a]"
              >
                {t('register')}
              </button>
              <button onClick={() => setShowLangPicker(true)}
                className="w-full px-4 py-2.5 text-left text-[10px] text-[#555] hover:text-[#888] mono transition-colors border-t border-[#1a1a1a] flex items-center justify-between">
                <span>// language</span>
                <span style={{ color: '#2B7FFF' }}>{SUPPORTED_LANGS.find(l => l.code === lang)?.flag || 'EN'}</span>
              </button>
              <div className="border-t border-[#1a1a1a]">
                <div className="px-4 py-2">
                  <span className="text-[10px] text-[#333] mono">{t('test_mode')}</span>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Language Picker */}
      {isOpen && showLangPicker && (
        <div className="absolute top-12 right-0 w-56 rounded-lg shadow-2xl overflow-hidden fade-in-up"
          style={{ background: '#111', border: '1px solid #222' }}>
          <div className="px-4 py-2 border-b border-[#1a1a1a] text-[10px] text-[#555] mono">// select language</div>
          {SUPPORTED_LANGS.map(l => (
            <button key={l.code} data-testid={`lang-${l.code}`}
              onClick={() => { setLang(l.code); setShowLangPicker(false); }}
              className="w-full px-4 py-2.5 text-left text-sm hover:bg-[#1a1a1a] transition-colors flex items-center gap-3"
              style={{ color: lang === l.code ? '#2B7FFF' : '#888', background: lang === l.code ? 'rgba(43,127,255,0.05)' : 'transparent' }}>
              <span className="text-[10px] mono w-5" style={{ color: lang === l.code ? '#2B7FFF' : '#555' }}>{l.flag}</span>
              <span className="mono text-xs">{l.name}</span>
              {lang === l.code && <span className="ml-auto text-[10px]" style={{ color: '#22D3A5' }}>●</span>}
            </button>
          ))}
          <button onClick={() => setShowLangPicker(false)}
            className="w-full px-4 py-2 text-xs text-[#555] hover:text-[#888] mono transition-colors border-t border-[#1a1a1a]">
            ← {t('back')}
          </button>
        </div>
      )}

      {/* Auth Form — Login */}
      {isOpen && showAuth && isLogin && (
        <div
          data-testid="auth-form-dropdown"
          className="absolute top-12 right-0 w-[calc(100vw-2rem)] sm:w-80 max-w-80 rounded-lg shadow-2xl overflow-hidden fade-in-up"
          style={{ background: '#111', border: '1px solid #222' }}
        >
          <div className="flex gap-0 border-b border-[#1a1a1a]">
            <button data-testid="dropdown-login-tab" onClick={() => { setIsLogin(true); setError(''); resetRegFlow(); }}
              className="flex-1 py-2.5 text-xs mono text-white bg-[#1a1a1a]">{t('sign_in')}</button>
            <button data-testid="dropdown-register-tab" onClick={() => { setIsLogin(false); setError(''); resetRegFlow(); }}
              className="flex-1 py-2.5 text-xs mono text-[#555] hover:text-[#888]">{t('register')}</button>
          </div>
          <form onSubmit={handleLogin} className="p-4 space-y-3">
            <div>
              <label className="block text-[10px] text-[#444] mb-1 mono">{t('email')}</label>
              <input data-testid="dropdown-email-input" type="email" value={email} onChange={e => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#0a0a0a] border border-[#222] text-white text-sm focus:border-[#22c55e] focus:outline-none transition-colors" placeholder="name@company.com" required />
            </div>
            <div>
              <label className="block text-[10px] text-[#444] mb-1 mono">{t('password')}</label>
              <input data-testid="dropdown-password-input" type="password" value={password} onChange={e => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#0a0a0a] border border-[#222] text-white text-sm focus:border-[#22c55e] focus:outline-none transition-colors" placeholder="********" required />
            </div>
            {error && <p data-testid="dropdown-auth-error" className="text-xs text-red-500 mono">{error}</p>}
            <button data-testid="dropdown-auth-submit" type="submit" disabled={loading}
              className="w-full py-2.5 rounded-md bg-[#22c55e] text-black text-sm font-semibold hover:bg-[#16a34a] transition-colors disabled:opacity-50 btn-glow">
              {loading ? '...' : t('sign_in')}
            </button>
            <button data-testid="auth-later-button" type="button" onClick={handleLater}
              className="w-full py-2 text-xs text-[#555] hover:text-[#888] mono transition-colors">{t('later')}</button>
          </form>
        </div>
      )}

      {/* Auth Form — Register multi-step */}
      {isOpen && showAuth && !isLogin && (
        <div
          data-testid="auth-form-dropdown"
          className="absolute top-12 right-0 w-[calc(100vw-2rem)] sm:w-80 max-w-80 rounded-lg shadow-2xl overflow-hidden fade-in-up"
          style={{ background: '#111', border: '1px solid #222', maxHeight: '80vh', overflowY: 'auto' }}
        >
          <div className="flex gap-0 border-b border-[#1a1a1a]">
            <button data-testid="dropdown-login-tab" onClick={() => { setIsLogin(true); setError(''); resetRegFlow(); }}
              className="flex-1 py-2.5 text-xs mono text-[#555] hover:text-[#888]">{t('sign_in')}</button>
            <button data-testid="dropdown-register-tab" onClick={() => { setIsLogin(false); setError(''); }}
              className="flex-1 py-2.5 text-xs mono text-white bg-[#1a1a1a]">{t('register')}</button>
          </div>

          {/* Step indicator */}
          <div className="flex items-center px-4 pt-3 pb-1 gap-1">
            {['form', 'role', selectedRole === 'boss' ? 'company' : 'invite'].map((step, i) => (
              <div key={i} style={{
                flex: 1, height: 2, borderRadius: 1,
                background: ['form', 'role', selectedRole === 'boss' ? 'company' : 'invite'].indexOf(regStep) >= i
                  ? 'var(--blue, #2B7FFF)' : 'rgba(255,255,255,0.08)',
                transition: 'background 0.3s',
              }} />
            ))}
          </div>

          {regStep === 'form' && (
            <form onSubmit={handleRegStep1} className="p-4 space-y-3">
              <div className="text-[10px] text-[#555] mono mb-1">{t('step_info')}</div>
              <div>
                <label className="block text-[10px] text-[#444] mb-1 mono">{t('full_name')}</label>
                <input data-testid="dropdown-name-input" type="text" value={fullName} onChange={e => setFullName(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-[#0a0a0a] border border-[#222] text-white text-sm focus:border-[#22c55e] focus:outline-none" placeholder="John Smith" required />
              </div>
              <div>
                <label className="block text-[10px] text-[#444] mb-1 mono">{t('email')}</label>
                <input data-testid="dropdown-email-input" type="email" value={email} onChange={e => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-[#0a0a0a] border border-[#222] text-white text-sm focus:border-[#22c55e] focus:outline-none" placeholder="name@company.com" required />
              </div>
              <div>
                <label className="block text-[10px] text-[#444] mb-1 mono">{t('password')}</label>
                <input data-testid="dropdown-password-input" type="password" value={password} onChange={e => setPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-[#0a0a0a] border border-[#222] text-white text-sm focus:border-[#22c55e] focus:outline-none" placeholder="********" required />
              </div>
              {error && <p data-testid="dropdown-auth-error" className="text-xs text-red-500 mono">{error}</p>}
              <button data-testid="reg-next-step" type="submit"
                className="w-full py-2.5 rounded-md bg-[#2B7FFF] text-white text-sm font-semibold hover:bg-[#1a6fe6] transition-colors">
                {t('next')}
              </button>
              <button type="button" onClick={handleLater} className="w-full py-2 text-xs text-[#555] hover:text-[#888] mono transition-colors">{t('later')}</button>
            </form>
          )}

          {/* Step 2: Role Selection */}
          {regStep === 'role' && (
            <div className="p-4 space-y-3">
              <div className="text-[10px] text-[#555] mono mb-1">{t('step_role')}</div>
              <div className="text-[11px] text-[#aaa] mono mb-3">{t('how_use')}</div>

              <button data-testid="role-select-boss" onClick={() => handleRoleSelect('boss')}
                className="w-full p-3 rounded-lg text-left transition-all hover:scale-[1.02]"
                style={{ background: 'rgba(255,107,0,0.08)', border: '1px solid rgba(255,107,0,0.2)' }}>
                <div className="flex items-center gap-3">
                  <div style={{ width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,107,0,0.15)', border: '1.5px solid rgba(255,107,0,0.5)', color: '#FF6B00', fontSize: 12, fontWeight: 700, fontFamily: "'JetBrains Mono',monospace" }}>B</div>
                  <div>
                    <div className="text-sm text-white font-semibold">{t('role_boss')}</div>
                    <div className="text-[10px] text-[#888] mono mt-0.5">{t('role_boss_desc')}</div>
                  </div>
                </div>
              </button>

              <button data-testid="role-select-employee" onClick={() => handleRoleSelect('employee')}
                className="w-full p-3 rounded-lg text-left transition-all hover:scale-[1.02]"
                style={{ background: 'rgba(34,211,165,0.08)', border: '1px solid rgba(34,211,165,0.2)' }}>
                <div className="flex items-center gap-3">
                  <div style={{ width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(34,211,165,0.15)', border: '1.5px solid rgba(34,211,165,0.5)', color: '#22D3A5', fontSize: 12, fontWeight: 700, fontFamily: "'JetBrains Mono',monospace" }}>E</div>
                  <div>
                    <div className="text-sm text-white font-semibold">{t('role_employee')}</div>
                    <div className="text-[10px] text-[#888] mono mt-0.5">{t('role_employee_desc')}</div>
                  </div>
                </div>
              </button>

              <button onClick={() => { setRegStep('form'); setError(''); }} className="w-full py-2 text-xs text-[#555] hover:text-[#888] mono transition-colors">
                {t('back')}
              </button>
            </div>
          )}

          {/* Step 3a: Boss — Create Company */}
          {regStep === 'company' && (
            <div className="p-4 space-y-3">
              <div className="text-[10px] text-[#555] mono mb-1">{t('step_company')}</div>

              <div>
                <label className="block text-[10px] text-[#444] mb-1 mono">{t('company_name')}</label>
                <input data-testid="company-name-input" type="text" value={companyName} onChange={e => setCompanyName(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-[#0a0a0a] border border-[#222] text-white text-sm focus:border-[#FF6B00] focus:outline-none" placeholder="Acme Corp" required />
              </div>

              <div>
                <label className="block text-[10px] text-[#444] mb-2 mono">{t('business_type')}</label>
                <div className="grid grid-cols-2 gap-2">
                  {templates && Object.entries(templates).map(([key, tmpl]) => (
                    <button key={key} data-testid={`btype-${key}`}
                      onClick={() => setBusinessType(key)}
                      className="p-2 rounded-md text-left transition-all"
                      style={{
                        background: businessType === key ? 'rgba(255,107,0,0.12)' : 'rgba(255,255,255,0.02)',
                        border: `1px solid ${businessType === key ? 'rgba(255,107,0,0.4)' : 'rgba(255,255,255,0.06)'}`,
                      }}>
                      <div className="text-[10px] font-semibold mono" style={{ color: businessType === key ? '#FF6B00' : '#ccc' }}>{tmpl.name}</div>
                      <div className="text-[8px] text-[#555] mono mt-0.5">{tmpl.departments?.slice(0, 2).join(', ')}</div>
                    </button>
                  ))}
                  {!templates && <div className="col-span-2 text-[10px] text-[#444] mono pulse-glow">{t('loading')}</div>}
                </div>
              </div>

              {error && <p data-testid="dropdown-auth-error" className="text-xs text-red-500 mono">{error}</p>}

              <button data-testid="dropdown-auth-submit" onClick={handleFinalRegister} disabled={loading || !companyName}
                className="w-full py-2.5 rounded-md text-sm font-semibold transition-colors disabled:opacity-50"
                style={{ background: '#FF6B00', color: '#000' }}>
                {loading ? '...' : t('create_company')}
              </button>

              <button onClick={() => { setRegStep('role'); setError(''); }} className="w-full py-2 text-xs text-[#555] hover:text-[#888] mono transition-colors">
                {t('back')}
              </button>
            </div>
          )}

          {/* Step 3b: Employee — Enter Invite Code */}
          {regStep === 'invite' && (
            <div className="p-4 space-y-3">
              <div className="text-[10px] text-[#555] mono mb-1">{t('step_join')}</div>

              <div>
                <label className="block text-[10px] text-[#444] mb-1 mono">{t('invite_code_label')}</label>
                <input data-testid="invite-code-input" type="text" value={inviteCode} onChange={e => setInviteCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-md bg-[#0a0a0a] border border-[#222] text-white text-sm text-center tracking-[4px] font-bold focus:border-[#22D3A5] focus:outline-none uppercase"
                  placeholder="XXXXXXXX" maxLength={8} />
                <div className="text-[9px] text-[#444] mono mt-1">{t('invite_code_hint')}</div>
              </div>

              {error && <p data-testid="dropdown-auth-error" className="text-xs text-red-500 mono">{error}</p>}

              <button data-testid="dropdown-auth-submit" onClick={handleFinalRegister} disabled={loading}
                className="w-full py-2.5 rounded-md text-sm font-semibold transition-colors disabled:opacity-50"
                style={{ background: '#22D3A5', color: '#000' }}>
                {loading ? '...' : inviteCode ? t('join_company') : t('reg_without_company')}
              </button>

              <button onClick={() => { setRegStep('role'); setError(''); }} className="w-full py-2 text-xs text-[#555] hover:text-[#888] mono transition-colors">
                {t('back')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
