import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Home, PlusSquare, User, Compass, Clapperboard, MessageCircle, Bell, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

export default function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchUnread = async () => {
      try { const { data } = await api.get('/notifications/unread-count'); setUnread(data.count); }
      catch {}
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => clearInterval(interval);
  }, [user]);

  if (!user) return null;

  const isActive = (path) => path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const navItems = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: Clapperboard, label: 'Clips', path: '/clips' },
    { icon: PlusSquare, label: 'Create', path: '/create-post' },
    { icon: Compass, label: 'Explore', path: '/explore' },
    { icon: User, label: 'Profile', path: `/profile/${user.username}` },
  ];

  return (
    <>
      {/* Top header */}
      <header style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000, height: 58,
        background: 'rgba(6,10,20,0.88)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px',
      }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Zap size={18} color="var(--primary)" strokeWidth={2.5} />
          <span style={{ fontFamily: 'var(--font-head)', fontSize: '1.2rem', fontWeight: 800, letterSpacing: '-0.04em', color: 'var(--text)' }}>SCORRA</span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Link to="/notifications" style={{ position: 'relative', padding: 8, borderRadius: 10, color: 'var(--text-3)', display: 'flex' }}>
            <Bell size={22} strokeWidth={1.6} />
            {unread > 0 && (
              <div style={{
                position: 'absolute', top: 4, right: 4, width: 16, height: 16, borderRadius: '50%',
                background: 'var(--plasma)', fontSize: 9, fontWeight: 700, color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '2px solid var(--bg)',
              }}>{unread > 9 ? '9+' : unread}</div>
            )}
          </Link>
          <Link to="/messages" style={{ padding: 8, borderRadius: 10, color: 'var(--text-3)', display: 'flex' }}>
            <MessageCircle size={22} strokeWidth={1.6} />
          </Link>
        </div>
      </header>

      {/* Bottom nav */}
      <nav style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 1000,
        background: 'rgba(6,10,20,0.95)', backdropFilter: 'blur(20px)',
        borderTop: '1px solid var(--border)', height: 60,
        display: 'flex', alignItems: 'center',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', width: '100%', maxWidth: 600, margin: '0 auto', padding: '0 8px' }}>
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Link key={item.label} to={item.path} style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                color: active ? 'var(--text)' : 'var(--text-3)',
                textDecoration: 'none', flex: 1, transition: 'color 0.15s',
                position: 'relative',
              }}>
                {/* Active pill bg */}
                {active && item.label === 'Create' && (
                  <div style={{
                    position: 'absolute', top: -4, width: 44, height: 44, borderRadius: 14,
                    background: 'var(--primary)', opacity: 0.15,
                  }} />
                )}
                <item.icon
                  size={item.label === 'Create' ? 26 : 22}
                  strokeWidth={active ? 2.2 : 1.6}
                  color={active ? (item.label === 'Create' ? 'var(--primary)' : 'var(--text)') : 'var(--text-3)'}
                />
                <span style={{ fontSize: '0.6rem', fontWeight: active ? 600 : 400, letterSpacing: '0.2px' }}>
                  {item.label}
                </span>
                {active && (
                  <div style={{
                    position: 'absolute', bottom: -8, width: 3, height: 3, borderRadius: '50%', background: 'var(--primary)',
                  }} />
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
