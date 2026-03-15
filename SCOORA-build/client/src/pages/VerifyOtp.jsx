import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

export default function VerifyOtp() {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(60);
  const inputs = useRef([]);
  const navigate = useNavigate();
  const location = useLocation();
  const { toast, ToastContainer } = useToast();
  const { user, updateUser } = useAuth();
  const { email: stateEmail, next = '/', mode = 'verify' } = location.state || {};
  const email = stateEmail || user?.email;

  useEffect(() => {
    if (!email) { navigate('/login'); return; }
    const timer = setInterval(() => setResendTimer(t => t > 0 ? t - 1 : 0), 1000);
    return () => clearInterval(timer);
  }, [email, navigate]);

  useEffect(() => {
    const loadAnime = async () => {
      const anime = (await import('https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.es.js')).default;
      anime({ targets: '.otp-box', scale: [0.7, 1], opacity: [0, 1], delay: anime.stagger(60), duration: 400, easing: 'easeOutBack' });
    };
    loadAnime();
  }, []);

  const handleChange = (idx, val) => {
    if (!/^\d?$/.test(val)) return;
    const next2 = [...otp];
    next2[idx] = val;
    setOtp(next2);
    if (val && idx < 5) inputs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) inputs.current[idx - 1]?.focus();
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(''));
      inputs.current[5]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < 6) return;
    setLoading(true);
    try {
      const endpoint = mode === 'reset' ? '/auth/reset-password' : '/auth/verify-otp';
      const body = mode === 'reset'
        ? { email, otp: code, newPassword: location.state.newPassword }
        : { email, otp: code };
      await api.post(endpoint, body);
      if (mode !== 'reset') {
        updateUser({ is_email_verified: true });
      }
      toast(mode === 'reset' ? 'Password reset! Please log in.' : 'Email verified!', 'success');
      setTimeout(() => navigate(mode === 'reset' ? '/login' : next), 1000);
    } catch (err) {
      toast(err.response?.data?.error || 'Invalid OTP', 'error');
      setOtp(['', '', '', '', '', '']);
      inputs.current[0]?.focus();
    } finally { setLoading(false); }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    try {
      await api.post('/auth/resend-otp', { email });
      setResendTimer(60);
      toast('New OTP sent!', 'success');
    } catch { toast('Failed to resend', 'error'); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <ToastContainer />
      <div style={{ width: '100%', maxWidth: 380 }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 60, height: 60, borderRadius: 18, marginBottom: 14,
            background: 'rgba(34,211,160,0.12)', border: '1px solid rgba(34,211,160,0.25)',
          }}>
            <ShieldCheck size={28} color="var(--green)" />
          </div>
          <h2 style={{ fontSize: '1.3rem' }}>Verify your email</h2>
          <p style={{ color: 'var(--text-3)', fontSize: 13, marginTop: 6 }}>
            We sent a 6-digit code to <strong style={{ color: 'var(--text-2)' }}>{email}</strong>
          </p>
        </div>

        <div className="card" style={{ padding: '28px 24px' }}>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 24 }} onPaste={handlePaste}>
            {otp.map((v, i) => (
              <input key={i} ref={el => inputs.current[i] = el}
                className="otp-box"
                value={v}
                onChange={e => handleChange(i, e.target.value)}
                onKeyDown={e => handleKeyDown(i, e)}
                maxLength={1}
                style={{
                  width: 46, height: 54, textAlign: 'center', fontSize: 22, fontWeight: 700,
                  borderRadius: 12, border: `2px solid ${v ? 'var(--primary)' : 'var(--border2)'}`,
                  background: v ? 'rgba(61,139,255,0.1)' : 'var(--surface)',
                  color: 'var(--text)', transition: 'all 0.2s',
                  opacity: 0,
                }}
              />
            ))}
          </div>

          <button className="btn btn-primary" disabled={otp.join('').length < 6 || loading}
            onClick={handleVerify} style={{ width: '100%', height: 46 }}>
            {loading ? <span className="spinner" /> : 'Verify Code'}
          </button>

          <div style={{ textAlign: 'center', marginTop: 16, fontSize: 13, color: 'var(--text-3)' }}>
            Didn't receive it?{' '}
            <button onClick={handleResend} style={{
              color: resendTimer > 0 ? 'var(--text-3)' : 'var(--primary)',
              background: 'none', border: 'none', cursor: resendTimer > 0 ? 'default' : 'pointer',
              fontSize: 13, fontWeight: 500,
            }}>
              {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend code'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
