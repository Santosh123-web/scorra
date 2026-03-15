import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Search, BadgeCheck, UserPlus, UserMinus, Compass } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  { value: '', label: 'All' },
  { value: 'athlete', label: '🏅 Athletes' },
  { value: 'coach', label: '🧠 Coaches' },
  { value: 'sponsor', label: '💼 Sponsors' },
];

export default function Explore() {
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [users, setUsers] = useState([]);
  const [trending, setTrending] = useState([]);
  const [loading, setLoading] = useState(false);
  const [following, setFollowing] = useState({});
  const { user: me } = useAuth();
  const debounce = useRef(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/users/suggestions?limit=12');
        setTrending(data);
      } catch {}
      setLoading(false);
    };
    load();

    const loadAnime = async () => {
      const anime = (await import('https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.es.js')).default;
      anime({ targets: '.explore-card', translateY: [12, 0], opacity: [0, 1], delay: anime.stagger(40), duration: 400, easing: 'easeOutExpo' });
    };
    setTimeout(loadAnime, 100);
  }, []);

  useEffect(() => {
    clearTimeout(debounce.current);
    if (!query && !role) { setUsers([]); return; }
    debounce.current = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/users/search?q=${encodeURIComponent(query)}&role=${role}`);
        setUsers(data);
        const loadAnime = async () => {
          const anime = (await import('https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.es.js')).default;
          anime({ targets: '.user-card', scale: [0.95, 1], opacity: [0, 1], delay: anime.stagger(30), duration: 300, easing: 'easeOutExpo' });
        };
        loadAnime();
      } catch {}
      setLoading(false);
    }, 350);
  }, [query, role]);

  const toggleFollow = async (userId, isFollowing) => {
    setFollowing(p => ({ ...p, [userId]: !isFollowing }));
    try {
      if (isFollowing) await api.delete(`/users/${userId}/follow`);
      else await api.post(`/users/${userId}/follow`);
    } catch { setFollowing(p => ({ ...p, [userId]: isFollowing })); }
  };

  const displayUsers = query || role ? users : trending;

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div style={{ padding: '16px 0 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Compass size={20} color="var(--cyan)" />
          <h2 style={{ fontSize: '1.1rem' }}>Explore</h2>
        </div>

        {/* Search bar */}
        <div style={{ marginBottom: 12, position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', pointerEvents: 'none' }} />
          <input
            placeholder="Search athletes, coaches, sponsors…"
            value={query} onChange={e => setQuery(e.target.value)}
            style={{ paddingLeft: 40 }}
          />
        </div>

        {/* Role filter */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 16, overflowX: 'auto', paddingBottom: 2 }}>
          {ROLES.map(r => (
            <button key={r.value} onClick={() => setRole(r.value)}
              style={{
                padding: '6px 14px', borderRadius: 'var(--r-full)', fontSize: 12, fontWeight: 500,
                whiteSpace: 'nowrap', cursor: 'pointer', border: '1px solid',
                borderColor: role === r.value ? 'var(--primary)' : 'var(--border2)',
                background: role === r.value ? 'rgba(61,139,255,0.12)' : 'transparent',
                color: role === r.value ? 'var(--primary)' : 'var(--text-2)',
                transition: 'all 0.15s',
              }}>
              {r.label}
            </button>
          ))}
        </div>

        {/* Section label */}
        {!query && !role && (
          <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 10 }}>Suggested for you</p>
        )}

        {/* User grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}><span className="spinner" /></div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {displayUsers.map(u => {
              const isFollowing = following[u.id] !== undefined ? following[u.id] : u.is_following;
              return (
                <div key={u.id} className="explore-card card" style={{ padding: '16px 12px', textAlign: 'center', opacity: 0 }}>
                  <Link to={`/profile/${u.username}`}>
                    <img src={u.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.full_name)}&background=162040&color=3d8bff&size=100`}
                      className="avatar" style={{ width: 56, height: 56, margin: '0 auto 8px', border: '2px solid var(--border2)' }} alt="" />
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, marginBottom: 2 }}>
                      <span style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 100 }}>{u.full_name}</span>
                      {u.is_verified && <BadgeCheck size={12} color="var(--primary)" />}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 6 }}>@{u.username}</div>
                    {u.bio && <p style={{ fontSize: 11, color: 'var(--text-2)', marginBottom: 8, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{u.bio}</p>}
                  </Link>
                  {u.id !== me?.id && (
                    <button onClick={() => toggleFollow(u.id, isFollowing)}
                      className={`btn ${isFollowing ? 'btn-outline' : 'btn-primary'}`}
                      style={{ fontSize: 11, padding: '5px 14px', gap: 4, borderRadius: 20, width: '100%' }}>
                      {isFollowing ? <><UserMinus size={12} /> Unfollow</> : <><UserPlus size={12} /> Follow</>}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!loading && displayUsers.length === 0 && query && (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-3)', fontSize: 14 }}>
            No users found for "{query}"
          </div>
        )}
      </div>
    </div>
  );
}
