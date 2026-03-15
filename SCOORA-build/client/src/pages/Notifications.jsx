import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Heart, MessageCircle, UserPlus, Sparkles } from 'lucide-react';
import api from '../utils/api';

const ICONS = {
  like: <Heart size={16} color="var(--plasma)" fill="var(--plasma)" />,
  comment: <MessageCircle size={16} color="var(--primary)" />,
  follow: <UserPlus size={16} color="var(--green)" />,
  system: <Sparkles size={16} color="var(--gold)" />,
};

const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400)}d ago`;
};

export default function Notifications() {
  const [notifs, setNotifs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/notifications');
        setNotifs(data);
        // Mark all as read
        await api.put('/notifications/read', {});
      } catch {}
      setLoading(false);
    };
    load();

    const loadAnime = async () => {
      const anime = (await import('https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.es.js')).default;
      setTimeout(() => {
        anime({ targets: '.notif-item', translateX: [-10, 0], opacity: [0, 1], delay: anime.stagger(35), duration: 350, easing: 'easeOutExpo' });
      }, 200);
    };
    loadAnime();
  }, []);

  return (
    <div className="page">
      <div className="container">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '16px 0 12px' }}>
          <Bell size={20} color="var(--primary)" />
          <h2 style={{ fontSize: '1.1rem' }}>Notifications</h2>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}><span className="spinner" /></div>
        ) : notifs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-3)' }}>
            <Bell size={36} style={{ display: 'block', margin: '0 auto 12px', opacity: 0.4 }} />
            <p style={{ fontSize: 14 }}>No notifications yet</p>
          </div>
        ) : (
          <div className="card" style={{ overflow: 'hidden' }}>
            {notifs.map((n, i) => (
              <div key={n.id} className="notif-item" style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px',
                borderBottom: i < notifs.length - 1 ? '1px solid var(--border)' : 'none',
                background: n.is_read ? 'transparent' : 'rgba(61,139,255,0.04)',
                opacity: 0,
              }}>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <img src={n.actor_avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(n.actor_name || 'S')}&background=162040&color=3d8bff`}
                    className="avatar" style={{ width: 40, height: 40 }} alt="" />
                  <div style={{
                    position: 'absolute', bottom: -2, right: -2, width: 18, height: 18, borderRadius: '50%',
                    background: 'var(--bg2)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: '1.5px solid var(--bg2)',
                  }}>
                    {ICONS[n.type] || ICONS.system}
                  </div>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 13, lineHeight: 1.4 }}>
                    <strong>{n.actor_name}</strong>{' '}
                    <span style={{ color: 'var(--text-2)' }}>{n.title}</span>
                  </p>
                  <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>{timeAgo(n.created_at)}</p>
                </div>
                {!n.is_read && (
                  <div style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--primary)', flexShrink: 0 }} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
