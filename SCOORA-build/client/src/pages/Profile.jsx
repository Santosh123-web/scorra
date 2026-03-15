import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { BadgeCheck, Settings, Camera, UserPlus, UserMinus, MessageCircle, Grid3X3, BookOpen } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import PostCard from '../components/PostCard';

export default function Profile() {
  const { id } = useParams(); // username
  const { user: me, updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('posts');
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const avatarRef = useRef();
  const { toast, ToastContainer } = useToast();
  const navigate = useNavigate();
  const isMe = me?.username === id || me?.id === id;

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const identifier = id;
        const { data } = await api.get(`/users/${identifier}`);
        setProfile(data);
        setEditForm({ full_name: data.full_name, bio: data.bio || '', location: data.location || '', website: data.website || '' });
        const postsRes = await api.get(`/posts/user/${data.id}`);
        setPosts(postsRes.data);
      } catch { toast('Profile not found', 'error'); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);

  useEffect(() => {
    const loadAnime = async () => {
      const anime = (await import('https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.es.js')).default;
      if (profile) {
        anime({ targets: '.profile-header', translateY: [-10, 0], opacity: [0, 1], duration: 500, easing: 'easeOutExpo' });
        anime({ targets: '.profile-stat', translateY: [8, 0], opacity: [0, 1], delay: anime.stagger(60, { start: 200 }), duration: 400, easing: 'easeOutExpo' });
      }
    };
    loadAnime();
  }, [profile]);

  const toggleFollow = async () => {
    if (!profile) return;
    const wasFollowing = profile.is_following;
    setProfile(p => ({ ...p, is_following: !p.is_following, follower_count: p.follower_count + (wasFollowing ? -1 : 1) }));
    try {
      if (wasFollowing) await api.delete(`/users/${profile.id}/follow`);
      else await api.post(`/users/${profile.id}/follow`);
    } catch {
      setProfile(p => ({ ...p, is_following: wasFollowing, follower_count: p.follower_count + (wasFollowing ? 1 : -1) }));
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const preview = URL.createObjectURL(file);
    setProfile(p => ({ ...p, avatar_url: preview }));
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      const { data } = await api.put('/users/profile', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      updateUser({ avatar_url: data.avatar_url });
      toast('Profile photo updated!', 'success');
    } catch { toast('Upload failed', 'error'); }
  };

  const handleSaveEdit = async () => {
    setSaving(true);
    try {
      const { data } = await api.put('/users/profile', editForm);
      setProfile(p => ({ ...p, ...editForm }));
      updateUser({ full_name: editForm.full_name });
      toast('Profile updated!', 'success');
      setEditOpen(false);
    } catch { toast('Update failed', 'error'); }
    finally { setSaving(false); }
  };

  const roleLabel = { athlete: '🏅 Athlete', coach: '🧠 Coach', sponsor: '💼 Sponsor', general: '⚡ Fan' };

  if (loading) return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span className="spinner" style={{ width: 32, height: 32 }} />
    </div>
  );

  if (!profile) return <div className="page"><div className="container" style={{ textAlign: 'center', paddingTop: 40 }}>Profile not found</div></div>;

  return (
    <div className="page">
      <ToastContainer />
      <div className="container">
        {/* Profile header */}
        <div className="profile-header" style={{ paddingTop: 12, opacity: 0 }}>
          {/* Avatar + quick actions row */}
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 14 }}>
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <img
                src={profile.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.full_name)}&background=162040&color=3d8bff&size=160`}
                className="avatar"
                style={{ width: 84, height: 84, border: '3px solid var(--primary)', boxShadow: '0 0 0 1px var(--bg2)' }}
                alt={profile.full_name}
              />
              {isMe && (
                <>
                  <button onClick={() => avatarRef.current.click()}
                    style={{
                      position: 'absolute', bottom: 0, right: 0, width: 26, height: 26,
                      borderRadius: '50%', background: 'var(--primary)', border: '2px solid var(--bg2)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                    }}>
                    <Camera size={12} color="#fff" />
                  </button>
                  <input ref={avatarRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />
                </>
              )}
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              {isMe ? (
                <>
                  <button onClick={() => setEditOpen(true)} className="btn btn-outline" style={{ fontSize: 13, padding: '8px 16px' }}>
                    Edit Profile
                  </button>
                  <Link to="/settings" className="btn btn-ghost" style={{ padding: '8px 10px' }}>
                    <Settings size={18} />
                  </Link>
                </>
              ) : (
                <>
                  <button onClick={toggleFollow} className={`btn ${profile.is_following ? 'btn-outline' : 'btn-primary'}`}
                    style={{ fontSize: 13, padding: '8px 18px', gap: 6 }}>
                    {profile.is_following ? <><UserMinus size={14} /> Unfollow</> : <><UserPlus size={14} /> Follow</>}
                  </button>
                  <Link to="/messages" className="btn btn-outline" style={{ padding: '8px 12px' }}>
                    <MessageCircle size={16} />
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Name + bio */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
              <h2 style={{ fontSize: '1.15rem' }}>{profile.full_name}</h2>
              {profile.is_verified && <BadgeCheck size={16} color="var(--primary)" />}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ color: 'var(--text-3)', fontSize: 13 }}>@{profile.username}</span>
              {profile.role && <span className="badge badge-blue" style={{ fontSize: 10 }}>{roleLabel[profile.role]}</span>}
              {profile.athlete_profile?.sport_category && (
                <span className="badge badge-cyan" style={{ fontSize: 10 }}>{profile.athlete_profile.sport_category}</span>
              )}
            </div>
            {profile.bio && <p style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.6 }}>{profile.bio}</p>}
            {profile.location && <p style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 4 }}>📍 {profile.location}</p>}
            {profile.website && (
              <a href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`}
                target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--primary)', marginTop: 2, display: 'block' }}>
                🔗 {profile.website}
              </a>
            )}
          </div>

          {/* Stats */}
          <div style={{ display: 'flex', gap: 0, borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '12px 0', marginBottom: 16 }}>
            {[
              { label: 'Posts', value: profile.post_count || 0 },
              { label: 'Followers', value: profile.follower_count || 0 },
              { label: 'Following', value: profile.following_count || 0 },
            ].map((stat, i) => (
              <div key={stat.label} className="profile-stat" style={{ flex: 1, textAlign: 'center', opacity: 0, borderRight: i < 2 ? '1px solid var(--border)' : 'none' }}>
                <div style={{ fontFamily: 'var(--font-head)', fontSize: '1.2rem', fontWeight: 700 }}>{stat.value.toLocaleString()}</div>
                <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 0, marginBottom: 12, borderBottom: '1px solid var(--border)' }}>
            {[
              { key: 'posts', icon: <Grid3X3 size={15} />, label: 'Posts' },
              { key: 'about', icon: <BookOpen size={15} />, label: 'About' },
            ].map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                style={{
                  flex: 1, padding: '10px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  fontSize: 13, background: 'none', border: 'none', cursor: 'pointer',
                  color: tab === t.key ? 'var(--primary)' : 'var(--text-3)',
                  borderBottom: `2px solid ${tab === t.key ? 'var(--primary)' : 'transparent'}`,
                  transition: 'all 0.2s',
                }}>
                {t.icon} {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Posts tab */}
        {tab === 'posts' && (
          <>
            {posts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-3)', fontSize: 14 }}>
                {isMe ? 'You haven\'t posted yet. Share something!' : 'No posts yet.'}
              </div>
            ) : (
              posts.map(p => <PostCard key={p.id} post={p} currentUserId={me?.id} onDelete={id => setPosts(prev => prev.filter(p => p.id !== id))} />)
            )}
          </>
        )}

        {/* About tab */}
        {tab === 'about' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {profile.athlete_profile && (
              <div className="card" style={{ padding: '16px' }}>
                <h3 style={{ fontSize: 14, marginBottom: 10, color: 'var(--text-2)' }}>Athlete Info</h3>
                {profile.athlete_profile.position && <p style={{ fontSize: 13 }}>Position: {profile.athlete_profile.position}</p>}
                {profile.athlete_profile.team && <p style={{ fontSize: 13 }}>Team: {profile.athlete_profile.team}</p>}
                {profile.athlete_profile.height && <p style={{ fontSize: 13 }}>Height: {profile.athlete_profile.height}</p>}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit profile modal */}
      {editOpen && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setEditOpen(false)}>
          <div className="modal">
            <div className="modal-handle" />
            <div style={{ padding: '0 20px 24px' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: 16 }}>Edit Profile</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  { key: 'full_name', label: 'Full Name', type: 'text' },
                  { key: 'bio', label: 'Bio', type: 'textarea' },
                  { key: 'location', label: 'Location', type: 'text' },
                  { key: 'website', label: 'Website', type: 'text' },
                ].map(f => (
                  <div key={f.key} className="form-group">
                    <label className="form-label">{f.label}</label>
                    {f.type === 'textarea'
                      ? <textarea value={editForm[f.key] || ''} onChange={e => setEditForm(p => ({ ...p, [f.key]: e.target.value }))} rows={3} />
                      : <input type={f.type} value={editForm[f.key] || ''} onChange={e => setEditForm(p => ({ ...p, [f.key]: e.target.value }))} />
                    }
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
                <button onClick={() => setEditOpen(false)} className="btn btn-outline" style={{ flex: 1 }}>Cancel</button>
                <button onClick={handleSaveEdit} disabled={saving} className="btn btn-primary" style={{ flex: 2 }}>
                  {saving ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
