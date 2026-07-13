import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (user) navigate('/', { replace: true });
  }, [user, navigate]);
  const { toast, ToastContainer } = useToast();
  const containerRef = useRef(null);
  const formRef = useRef(null);

  useEffect(() => {
    const loadAnime = async () => {
      const anime = (await import('https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.es.js')).default;
      anime({ targets: '.login-logo', translateY: [-30, 0], opacity: [0, 1], duration: 800, easing: 'easeOutExpo' });
      anime({ targets: '.login-field', translateY: [20, 0], opacity: [0, 1], delay: anime.stagger(80, { start: 300 }), duration: 600, easing: 'easeOutExpo' });
      anime({ targets: '.login-btn', scale: [0.9, 1], opacity: [0, 1], duration: 500, delay: 700, easing: 'easeOutBack' });
      // Floating particles
      anime({ targets: '.particle', translateY: [0, -20], opacity: [0.3, 0], direction: 'alternate', loop: true, delay: anime.stagger(300), duration: 2000, easing: 'easeInOutSine' });
    };
    loadAnime();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await login(form.email, form.password);
      if (res?.redirect) navigate(res.redirect);
      else navigate('/');
    } catch (err) {
      const msg = err.response?.data?.error || 'Login failed';
      if (err.response?.status === 403 || msg.toLowerCase().includes('verify')) {
        toast('Please verify your email. We resent the code.', 'warning');
        navigate('/verify-otp', { state: { email: form.email, next: '/' } });
      } else {
        toast(msg, 'error');
      }
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', position: 'relative', overflow: 'hidden' }}>
      <ToastContainer />
      {/* Decorative particles */}
      {[...Array(6)].map((_, i) => (
        <div key={i} className="particle" style={{
          position: 'absolute', width: 4, height: 4, borderRadius: '50%',
          background: i % 2 === 0 ? 'var(--primary)' : 'var(--cyan)',
          left: `${15 + i * 14}%`, top: `${20 + (i % 3) * 25}%`,
          opacity: 0.3, pointerEvents: 'none',
        }} />
      ))}

      <div ref={containerRef} style={{ width: '100%', maxWidth: 420 }}>
        {/* Logo */}
        <div className="login-logo" style={{ textAlign: 'center', marginBottom: 40, opacity: 0 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 64, height: 64, borderRadius: 20, marginBottom: 16,
            background: 'linear-gradient(135deg, var(--primary), var(--cyan))',
            boxShadow: '0 8px 32px rgba(61,139,255,0.35)',
          }}>
            <Zap size={30} color="#fff" strokeWidth={2.5} />
          </div>
          <h1 style={{ fontFamily: 'var(--font-head)', fontSize: '2rem', letterSpacing: '-0.05em', color: 'var(--text)' }}>SCORRA</h1>
          <p style={{ color: 'var(--text-3)', fontSize: 13, marginTop: 4 }}>Pro Social for Athletes</p>
        </div>

        <div ref={formRef} className="card" style={{ padding: '32px 28px' }}>
          <h2 className="login-field" style={{ fontSize: '1.2rem', marginBottom: 24, opacity: 0 }}>Welcome back</h2>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="login-field form-group" style={{ opacity: 0 }}>
              <label className="form-label">Email</label>
              <div className="input-group">
                <Mail size={16} className="input-icon" />
                <input type="email" placeholder="you@example.com" value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required autoComplete="email" />
              </div>
            </div>

            <div className="login-field form-group" style={{ opacity: 0 }}>
              <label className="form-label">Password</label>
              <div className="input-group" style={{ position: 'relative' }}>
                <Lock size={16} className="input-icon" />
                <input type={show ? 'text' : 'password'} placeholder="••••••••" value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required style={{ paddingRight: 44 }} autoComplete="current-password" />
                <button type="button" onClick={() => setShow(s => !s)} style={{
                  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                  color: 'var(--text-3)', padding: 4,
                }}>
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div style={{ textAlign: 'right', marginTop: 4 }}>
                <Link to="/forgot-password" style={{ fontSize: 12, color: 'var(--primary)' }}>Forgot password?</Link>
              </div>
            </div>

            <button type="submit" className="login-btn btn btn-primary" disabled={loading} style={{ width: '100%', marginTop: 4, opacity: 0, height: 46 }}>
              {loading ? <span className="spinner" /> : 'Sign In'}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: 24, fontSize: 13, color: 'var(--text-3)' }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 500 }}>Create one</Link>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: 24, fontSize: 11, color: 'var(--text-3)' }}>
          By signing in you agree to our{' '}
          <a href="https://scorra.app/privacy-policy" target="_blank" rel="noreferrer" style={{ color: 'var(--text-2)' }}>Privacy Policy</a>
          {' '}and{' '}
          <a href="https://scorra.app/terms" target="_blank" rel="noreferrer" style={{ color: 'var(--text-2)' }}>Terms of Service</a>
        </div>
      </div>
    </div>
  );
}
