import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft, KeyRound } from 'lucide-react';
import api from '../utils/api';
import { useToast } from '../hooks/useToast';

export default function ForgotPassword() {
  const [step, setStep] = useState(1); // 1=email, 2=otp+new pass
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast, ToastContainer } = useToast();
  const navigate = useNavigate();

  const sendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      toast('OTP sent to your email', 'success');
      setStep(2);
    } catch (err) {
      toast(err.response?.data?.error || 'Failed to send OTP', 'error');
    } finally { setLoading(false); }
  };

  const resetPass = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { email, otp, newPassword });
      toast('Password reset! Please log in.', 'success');
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      toast(err.response?.data?.error || 'Invalid OTP or error', 'error');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <ToastContainer />
      <div style={{ width: '100%', maxWidth: 400 }}>
        <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-3)', fontSize: 13, marginBottom: 24 }}>
          <ArrowLeft size={15} /> Back to login
        </Link>

        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 58, height: 58, borderRadius: 16, marginBottom: 14,
            background: 'rgba(61,139,255,0.1)', border: '1px solid rgba(61,139,255,0.25)',
          }}>
            <KeyRound size={26} color="var(--primary)" />
          </div>
          <h2 style={{ fontSize: '1.3rem' }}>{step === 1 ? 'Forgot password?' : 'Reset your password'}</h2>
          <p style={{ color: 'var(--text-3)', fontSize: 13, marginTop: 6 }}>
            {step === 1 ? "Enter your email and we'll send a reset code" : `Enter the OTP sent to ${email}`}
          </p>
        </div>

        <div className="card" style={{ padding: '28px 24px' }}>
          {step === 1 ? (
            <form onSubmit={sendOtp} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Email address</label>
                <div className="input-group">
                  <Mail size={15} className="input-icon" />
                  <input type="email" placeholder="you@example.com" value={email}
                    onChange={e => setEmail(e.target.value)} required autoComplete="email" />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', height: 44 }}>
                {loading ? <span className="spinner" /> : 'Send Reset Code'}
              </button>
            </form>
          ) : (
            <form onSubmit={resetPass} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">OTP Code</label>
                <input placeholder="6-digit code" maxLength={6} value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, ''))}
                  style={{ textAlign: 'center', letterSpacing: 8, fontSize: 20 }} required />
              </div>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input type="password" placeholder="Min 8 characters" value={newPassword}
                  onChange={e => setNewPassword(e.target.value)} minLength={8} required autoComplete="new-password" />
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading || newPassword.length < 8}
                style={{ width: '100%', height: 44 }}>
                {loading ? <span className="spinner" /> : 'Reset Password'}
              </button>
              <button type="button" onClick={() => setStep(1)} className="btn btn-outline" style={{ width: '100%' }}>
                Change email
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
