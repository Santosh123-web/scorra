import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Lock, Bell, Shield, Trash2, LogOut, UserPlus, ChevronRight, ExternalLink, Moon, Globe, HelpCircle, FileText, Info } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

export default function Settings() {
  const { user, accounts, activeId, logout, switchAccount } = useAuth();
  const navigate = useNavigate();
  const { toast, ToastContainer } = useToast();
  const [panel, setPanel] = useState(null); // 'password' | 'delete' | null
  const [passForm, setPassForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingPass, setSavingPass] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState({ likes: true, comments: true, follows: true, messages: true });

  useEffect(() => {
    const loadAnime = async () => {
      const anime = (await import('https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.es.js')).default;
      anime({ targets: '.settings-row', translateX: [-12, 0], opacity: [0, 1], delay: anime.stagger(30), duration: 350, easing: 'easeOutExpo' });
    };
    setTimeout(loadAnime, 50);
  }, [panel]);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passForm.newPassword !== passForm.confirmPassword) { toast('Passwords do not match', 'error'); return; }
    if (passForm.newPassword.length < 8) { toast('Password must be at least 8 characters', 'error'); return; }
    setSavingPass(true);
    try {
      await api.post('/auth/change-password', { currentPassword: passForm.currentPassword, newPassword: passForm.newPassword });
      toast('Password changed! Please log in again.', 'success');
      setTimeout(() => logout(), 1500);
    } catch (err) {
      toast(err.response?.data?.error || 'Failed to change password', 'error');
    } finally { setSavingPass(false); }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('This will permanently delete your account. Are you sure?')) return;
    try {
      await api.delete('/users/account');
      await logout();
      navigate('/login');
    } catch { toast('Failed to delete account', 'error'); }
  };

  const Section = ({ title, children }) => (
    <div style={{ marginBottom: 24 }}>
      <p style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 500, marginBottom: 8, paddingLeft: 4 }}>{title}</p>
      <div className="card" style={{ overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  );

  const Row = ({ icon, label, sub, onClick, danger, href, rightEl }) => (
    <a href={href} target={href ? '_blank' : undefined} rel="noreferrer"
      onClick={!href ? (e => { e.preventDefault(); onClick?.(); }) : undefined}
      className="settings-row"
      style={{
        display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px',
        borderBottom: '1px solid var(--border)', cursor: 'pointer',
        textDecoration: 'none', color: 'inherit', opacity: 0,
        transition: 'background 0.15s',
      }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--surface)'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
      <div style={{ color: danger ? 'var(--plasma)' : 'var(--text-3)', flexShrink: 0 }}>{icon}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, color: danger ? 'var(--plasma)' : 'var(--text)', fontWeight: 500 }}>{label}</div>
        {sub && <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 1 }}>{sub}</div>}
      </div>
      {rightEl || (href ? <ExternalLink size={14} color="var(--text-3)" /> : <ChevronRight size={16} color="var(--text-3)" />)}
    </a>
  );

  const ToggleRow = ({ icon, label, sub, value, onChange }) => (
    <div className="settings-row" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', borderBottom: '1px solid var(--border)', opacity: 0 }}>
      <div style={{ color: 'var(--text-3)', flexShrink: 0 }}>{icon}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)' }}>{label}</div>
        {sub && <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 1 }}>{sub}</div>}
      </div>
      <button onClick={() => onChange(!value)} style={{
        width: 44, height: 24, borderRadius: 12, background: value ? 'var(--primary)' : 'var(--surface2)',
        border: 'none', cursor: 'pointer', position: 'relative', transition: 'background 0.2s', flexShrink: 0,
      }}>
        <div style={{
          position: 'absolute', top: 2, left: value ? 22 : 2, width: 20, height: 20,
          borderRadius: '50%', background: '#fff', transition: 'left 0.2s',
          boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
        }} />
      </button>
    </div>
  );

  return (
    <div className="page">
      <ToastContainer />
      <div className="container">
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0 20px' }}>
          {panel ? (
            <button onClick={() => setPanel(null)} style={{ color: 'var(--text-2)', background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
              <ArrowLeft size={20} />
            </button>
          ) : (
            <Link to={`/profile/${user?.username}`} style={{ color: 'var(--text-2)', padding: 4 }}>
              <ArrowLeft size={20} />
            </Link>
          )}
          <h2 style={{ fontSize: '1.1rem' }}>
            {panel === 'password' ? 'Change Password' : panel === 'delete' ? 'Delete Account' : 'Settings'}
          </h2>
        </div>

        {/* ── Main settings ── */}
        {!panel && (
          <>
            {/* Accounts */}
            <Section title="Accounts">
              {accounts.map(acc => (
                <button key={acc.user?.id} onClick={() => { switchAccount(acc.user.id); navigate('/'); }}
                  className="settings-row"
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', width: '100%',
                    background: acc.user?.id === activeId ? 'rgba(61,139,255,0.06)' : 'none',
                    border: 'none', borderBottom: '1px solid var(--border)', cursor: 'pointer', textAlign: 'left', opacity: 0,
                  }}>
                  <img src={acc.user?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(acc.user?.full_name || 'U')}&background=162040&color=3d8bff`}
                    className="avatar" style={{ width: 40, height: 40 }} alt="" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{acc.user?.full_name}</div>
                    <div style={{ fontSize: 12, color: 'var(--cyan)' }}>@{acc.user?.username}</div>
                  </div>
                  {acc.user?.id === activeId && (
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green)', flexShrink: 0 }} />
                  )}
                </button>
              ))}
              <Row icon={<UserPlus size={18} />} label="Add another account" sub="Sign in with a different account"
                onClick={() => navigate('/login')} />
            </Section>

            {/* Security */}
            <Section title="Security">
              <Row icon={<Lock size={18} />} label="Change Password" sub="Update your account password"
                onClick={() => setPanel('password')} />
            </Section>

            {/* Notifications */}
            <Section title="Notifications">
              <ToggleRow icon={<Bell size={18} />} label="Likes" sub="Notify when someone likes your post"
                value={notifPrefs.likes} onChange={v => setNotifPrefs(p => ({ ...p, likes: v }))} />
              <ToggleRow icon={<Bell size={18} />} label="Comments"
                value={notifPrefs.comments} onChange={v => setNotifPrefs(p => ({ ...p, comments: v }))} />
              <ToggleRow icon={<Bell size={18} />} label="New Followers"
                value={notifPrefs.follows} onChange={v => setNotifPrefs(p => ({ ...p, follows: v }))} />
              <ToggleRow icon={<Bell size={18} />} label="Messages"
                value={notifPrefs.messages} onChange={v => setNotifPrefs(p => ({ ...p, messages: v }))} />
            </Section>

            {/* Support & Legal */}
            <Section title="Support & Legal">
              <Row icon={<HelpCircle size={18} />} label="Help & Support" sub="Get help or contact us"
                href="https://scorra.app/support" />
              <Row icon={<FileText size={18} />} label="Privacy Policy"
                href="https://scorra.app/privacy-policy" />
              <Row icon={<FileText size={18} />} label="Terms of Service"
                href="https://scorra.app/terms" />
              <Row icon={<Info size={18} />} label="About Scorra" sub="Version 1.0.0" onClick={() => {}} />
            </Section>

            {/* Account actions */}
            <Section title="Account">
              <Row icon={<LogOut size={18} />} label="Sign Out" sub={`Signed in as @${user?.username}`}
                onClick={() => { logout(); navigate('/login'); }} />
              <Row icon={<Trash2 size={18} />} label="Delete Account" sub="Permanently remove your account" danger
                onClick={() => setPanel('delete')} />
            </Section>

            <div style={{ height: 20 }} />
          </>
        )}

        {/* ── Change Password panel ── */}
        {panel === 'password' && (
          <div className="card" style={{ padding: '24px 20px' }}>
            <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[
                { key: 'currentPassword', label: 'Current Password' },
                { key: 'newPassword', label: 'New Password' },
                { key: 'confirmPassword', label: 'Confirm New Password' },
              ].map(f => (
                <div key={f.key} className="form-group">
                  <label className="form-label">{f.label}</label>
                  <input type="password" placeholder="••••••••" value={passForm[f.key]}
                    onChange={e => setPassForm(p => ({ ...p, [f.key]: e.target.value }))} required minLength={f.key !== 'currentPassword' ? 8 : undefined} autoComplete={f.key === 'currentPassword' ? 'current-password' : 'new-password'} />
                </div>
              ))}
              <div style={{ height: 4 }} />
              <button type="submit" className="btn btn-primary" disabled={savingPass} style={{ height: 44 }}>
                {savingPass ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : 'Update Password'}
              </button>
              <p style={{ fontSize: 12, color: 'var(--text-3)', textAlign: 'center' }}>
                You'll be signed out after changing your password.
              </p>
            </form>
          </div>
        )}

        {/* ── Delete Account panel ── */}
        {panel === 'delete' && (
          <div className="card" style={{ padding: '24px 20px', textAlign: 'center' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(255,92,43,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <Trash2 size={24} color="var(--plasma)" />
            </div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: 8 }}>Delete your account?</h3>
            <p style={{ color: 'var(--text-3)', fontSize: 13, marginBottom: 24, lineHeight: 1.6 }}>
              This action is permanent and cannot be undone. All your posts, followers, and data will be removed.
            </p>
            <button onClick={handleDeleteAccount} className="btn btn-danger" style={{ width: '100%', height: 44, marginBottom: 12 }}>
              Yes, permanently delete my account
            </button>
            <button onClick={() => setPanel(null)} className="btn btn-outline" style={{ width: '100%' }}>
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
