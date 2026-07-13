import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Calendar, Trophy, Eye, EyeOff, Zap, ChevronRight, ChevronLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

const ROLES = [
  { value: 'athlete', label: 'Athlete', icon: '🏅', desc: 'Compete, showcase & get scouted' },
  { value: 'coach', label: 'Coach', icon: '🧠', desc: 'Manage athletes & post drills' },
  { value: 'sponsor', label: 'Sponsor', icon: '💼', desc: 'Discover & sponsor talent' },
  { value: 'general', label: 'Fan', icon: '⚡', desc: 'Follow athletes & explore content' },
];

const SPORTS = ['Football','Basketball','Tennis','Cricket','Swimming','Athletics','Boxing','Cycling',
  'Wrestling','Volleyball','Badminton','Table Tennis','Rugby','Baseball','Gymnastics','Other'];

export default function Register() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    full_name: '', username: '', email: '', password: '',
    date_of_birth: '', sport_category: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const { toast, ToastContainer } = useToast();

  useEffect(() => {
    const loadAnime = async () => {
      const anime = (await import('https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.es.js')).default;
      anime({ targets: '.step-card', opacity: [0, 1], translateY: [16, 0], duration: 400, easing: 'easeOutExpo' });
    };
    loadAnime();
  }, [step]);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await register(form);
      toast('Account created. Check your email for the 6-digit code.', 'success');
      navigate('/verify-otp', { state: { email: form.email, next: '/' } });
    } catch (err) {
      const msg = err.response?.data?.error || 'Registration failed';
      const details = err.response?.data?.details;
      if (details && Array.isArray(details)) {
        toast(`${msg}: ${details.map(d => d.message).join(', ')}`, 'error');
      } else {
        toast(msg, 'error');
      }
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <ToastContainer />
      <div style={{ width: '100%', maxWidth: 460 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Zap size={22} color="var(--primary)" />
            <span style={{ fontFamily: 'var(--font-head)', fontSize: '1.5rem', fontWeight: 800 }}>SCORRA</span>
          </div>
          <p style={{ color: 'var(--text-3)', fontSize: 13 }}>Create your athlete profile</p>
        </div>

        {/* Step indicator */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 24 }}>
          {[1, 2, 3].map(s => (
            <div key={s} style={{
              flex: 1, height: 3, borderRadius: 3,
              background: s <= step ? 'var(--primary)' : 'var(--surface2)',
              transition: 'background 0.3s',
            }} />
          ))}
        </div>

        <form className="step-card card" style={{ padding: '28px 24px' }} onSubmit={e => e.preventDefault()}>
          {/* Step 1: Role */}
          {step === 1 && (
            <div>
              <h2 style={{ fontSize: '1.1rem', marginBottom: 6 }}>I am a…</h2>
              <p style={{ color: 'var(--text-3)', fontSize: 13, marginBottom: 20 }}>Choose your role on Scorra</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {ROLES.map(r => (
                  <button key={r.value} onClick={() => { set('role', r.value); }}
                    style={{
                      padding: '16px 12px', borderRadius: 'var(--r-md)', textAlign: 'left', cursor: 'pointer',
                      border: `2px solid ${form.role === r.value ? 'var(--primary)' : 'var(--border2)'}`,
                      background: form.role === r.value ? 'rgba(61,139,255,0.1)' : 'var(--surface)',
                      transition: 'all 0.2s',
                    }}>
                    <div style={{ fontSize: 24, marginBottom: 6 }}>{r.icon}</div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{r.label}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>{r.desc}</div>
                  </button>
                ))}
              </div>
              <button className="btn btn-primary" disabled={!form.role} onClick={() => setStep(2)}
                style={{ width: '100%', marginTop: 20 }}>
                Continue <ChevronRight size={16} />
              </button>
            </div>
          )}

          {/* Step 2: Personal info */}
          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2 style={{ fontSize: '1.1rem', marginBottom: 2 }}>Your details</h2>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <div className="input-group">
                  <User size={15} className="input-icon" />
                  <input placeholder="Jane Doe" value={form.full_name} onChange={e => set('full_name', e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Username *</label>
                <div className="input-group">
                  <span className="input-icon" style={{ fontSize: 13, color: 'var(--text-3)' }}>@</span>
                  <input placeholder="janedoe" value={form.username} onChange={e => set('username', e.target.value.toLowerCase().replace(/[^a-z0-9]/g,''))} autoComplete="username" />
                </div>
                {form.username && form.username.length > 0 && form.username.length < 3 && (
                  <p style={{ fontSize: 11, color: 'var(--red)', marginTop: 4 }}>Username must be at least 3 characters</p>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <div className="input-group">
                  <Mail size={15} className="input-icon" />
                  <input type="email" placeholder="you@example.com" value={form.email} onChange={e => set('email', e.target.value)} autoComplete="email" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <div className="input-group">
                  <Calendar size={15} className="input-icon" />
                  <input type="date" value={form.date_of_birth} onChange={e => set('date_of_birth', e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <button className="btn btn-outline" onClick={() => setStep(1)} style={{ flex: 1 }}>
                  <ChevronLeft size={16} /> Back
                </button>
                <button className="btn btn-primary"
                  disabled={!form.full_name || !form.username || form.username.length < 3 || !form.email}
                  onClick={() => setStep(3)} style={{ flex: 2 }}>
                  Continue <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Password + Sport */}
          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2 style={{ fontSize: '1.1rem', marginBottom: 2 }}>Final step</h2>
              <div className="form-group">
                <label className="form-label">Password *</label>
                <div className="input-group" style={{ position: 'relative' }}>
                  <Lock size={15} className="input-icon" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    placeholder="Min 8 chars, include letters & numbers"
                    value={form.password}
                    onChange={e => set('password', e.target.value)}
                    style={{ paddingRight: 44 }}
                    autoComplete="new-password"
                  />
                  <button type="button" onClick={() => setShowPass(s => !s)}
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }}>
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {form.password && (
                  <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
                    {['Length (8+)', 'Letter', 'Number'].map((req, i) => {
                      const checks = [
                        form.password.length >= 8,
                        /[A-Za-z]/.test(form.password),
                        /\d/.test(form.password),
                      ];
                      return <span key={req} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20,
                        background: checks[i] ? 'rgba(34,211,160,0.12)' : 'var(--surface2)',
                        color: checks[i] ? 'var(--green)' : 'var(--text-3)' }}>{req}</span>;
                    })}
                  </div>
                )}
              </div>
              {(form.role === 'athlete' || form.role === 'coach') && (
                <div className="form-group">
                  <label className="form-label"><Trophy size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />Sport Category</label>
                  <select value={form.sport_category} onChange={e => set('sport_category', e.target.value)}>
                    <option value="">Select your sport</option>
                    {SPORTS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <button className="btn btn-outline" onClick={() => setStep(2)} style={{ flex: 1 }}>
                  <ChevronLeft size={16} /> Back
                </button>
                <button className="btn btn-primary"
                  disabled={!form.password || !(/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(form.password)) || loading}
                  onClick={handleSubmit} style={{ flex: 2 }}>
                  {loading ? <span className="spinner" /> : 'Create Account'}
                </button>
              </div>
              <p style={{ fontSize: 11, color: 'var(--text-3)', textAlign: 'center' }}>
                By registering you agree to our{' '}
                <a href="https://scorra.app/privacy-policy" target="_blank" rel="noreferrer" style={{ color: 'var(--text-2)' }}>Privacy Policy</a>
              </p>
            </div>
          )}
        </form>

        <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text-3)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 500 }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
