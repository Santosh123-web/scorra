import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Camera, Settings, MapPin, Globe, BadgeCheck, Grid3X3, UserPlus, UserMinus,
  MessageCircle, Trophy, BarChart3, Users, X, Plus, Edit2, Trash2
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import PostCard from '../components/PostCard';

export default function Profile() {
  const { id } = useParams();
  const { user: me, updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('posts');
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  // Achievements state
  const [achievements, setAchievements] = useState([]);
  const [achModal, setAchModal] = useState(null); // null | { mode: 'add'|'edit', data?: {} }

  // Mentors state
  const [mentors, setMentors] = useState([]);
  const [mentorsLoading, setMentorsLoading] = useState(false);

  // Follower/Following list modal state
  const [listModal, setListModal] = useState(null);
  const [listData, setListData] = useState([]);
  const [listLoading, setListLoading] = useState(false);

  const avatarRef = useRef();
  const coverRef = useRef();
  const { toast, ToastContainer } = useToast();
  const navigate = useNavigate();
  const isMe = me?.username === id || me?.id === id;

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/users/${id}`);
      setProfile(data);
      setEditForm({
        full_name: data.full_name, bio: data.bio || '',
        location: data.location || '', website: data.website || '',
        athlete: data.athlete_profile || {}
      });
      const postsRes = await api.get(`/posts/user/${data.id}`);
      setPosts(postsRes.data);
      // Load achievements
      try {
        const achRes = await api.get(`/achievements/${data.id}`);
        setAchievements(achRes.data || []);
      } catch { setAchievements([]); }
    } catch { toast('Profile not found', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [id]);

  // Load mentors (following list)
  useEffect(() => {
    if (tab === 'mentors' && profile) {
      setMentorsLoading(true);
      api.get(`/users/${profile.id}/following`)
        .then(res => setMentors(res.data))
        .catch(() => setMentors([]))
        .finally(() => setMentorsLoading(false));
    }
  }, [tab, profile]);

  // Animate on profile load
  useEffect(() => {
    const run = async () => {
      try {
        const anime = (await import('https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.es.js')).default;
        if (profile) {
          const h = document.querySelector('.profile-header');
          if (h) h.style.opacity = '1';
          anime({ targets: '.profile-header', translateY: [-20, 0], opacity: [0, 1], duration: 800, easing: 'easeOutExpo' });
          anime({ targets: '.metric-chip', scale: [0.9, 1], opacity: [0, 1], delay: anime.stagger(80, { start: 300 }), duration: 500, easing: 'easeOutExpo' });
        }
      } catch {}
    };
    run();
  }, [profile]);

  const toggleFollow = async () => {
    if (!profile) return;
    const was = profile.is_following;
    setProfile(p => ({ ...p, is_following: !p.is_following, follower_count: p.follower_count + (was ? -1 : 1) }));
    try {
      if (was) await api.delete(`/users/${profile.id}/follow`);
      else await api.post(`/users/${profile.id}/follow`);
    } catch {
      setProfile(p => ({ ...p, is_following: was, follower_count: p.follower_count + (was ? 1 : -1) }));
    }
  };

  const fetchList = async (type) => {
    if (!profile) return;
    setListModal({ title: type === 'followers' ? 'Followers' : 'Following', type });
    setListLoading(true); setListData([]);
    try { const { data } = await api.get(`/users/${profile.id}/${type}`); setListData(data); }
    catch { toast('Failed to load list', 'error'); }
    finally { setListLoading(false); }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    setProfile(p => ({ ...p, avatar_url: URL.createObjectURL(file) }));
    try {
      const fd = new FormData(); fd.append('avatar', file);
      const { data } = await api.put('/users/profile', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      updateUser({ avatar_url: data.avatar_url }); toast('Photo updated!', 'success');
    } catch { toast('Upload failed', 'error'); }
  };

  const handleCoverChange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    setProfile(p => ({ ...p, cover_url: URL.createObjectURL(file) }));
    try {
      const fd = new FormData(); fd.append('avatar', file);
      const { data } = await api.put('/users/profile', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setProfile(p => ({ ...p, cover_url: data.avatar_url })); toast('Cover updated!', 'success');
    } catch { toast('Upload failed', 'error'); }
  };

  const handleSaveEdit = async () => {
    setSaving(true);
    try {
      const { data } = await api.put('/users/profile', { ...editForm });
      setProfile(data); updateUser({ full_name: data.full_name }); toast('Profile updated!', 'success'); setEditOpen(false);
    } catch { toast('Update failed', 'error'); }
    finally { setSaving(false); }
  };

  const handlePostUpdate = (postId, updatedPost) => {
    setPosts(prev => prev.map(p => p.id === postId ? { ...p, ...updatedPost } : p));
  };

  // Achievement CRUD
  const handleSaveAchievement = async (formData) => {
    try {
      if (achModal.mode === 'add') {
        const { data } = await api.post('/achievements', formData);
        setAchievements(data);
      } else {
        const { data } = await api.put(`/achievements/${achModal.data.id}`, formData);
        setAchievements(data);
      }
      toast('Achievement saved!', 'success');
      setAchModal(null);
    } catch { toast('Failed to save achievement', 'error'); }
  };

  const handleDeleteAchievement = async (achId) => {
    if (!window.confirm('Delete this achievement?')) return;
    try {
      const { data } = await api.delete(`/achievements/${achId}`);
      setAchievements(data); toast('Deleted!', 'success');
    } catch { toast('Failed to delete', 'error'); }
  };

  const roleLabel = { athlete: 'Pro Athlete', coach: 'Coach', sponsor: 'Sponsor', general: 'Fan' };

  if (loading) return (
    <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span className="spinner" style={{ width: 32, height: 32 }} />
    </div>
  );

  if (!profile) return <div className="page"><div className="container" style={{ textAlign: 'center', paddingTop: 40 }}>Profile not found</div></div>;

  return (
    <div className="page" style={{ paddingTop: 0 }}>
      <ToastContainer />

      {/* Cover */}
      <div className="cover-photo">
        {profile.cover_url ? <img src={profile.cover_url} alt="Cover" /> :
          <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #0a1628 0%, #162040 40%, #1a3060 100%)' }} />}
        {isMe && (
          <button onClick={() => coverRef.current.click()} style={{
            position: 'absolute', top: 16, right: 16, zIndex: 10, background: 'rgba(0,0,0,0.5)', padding: '6px 12px',
            borderRadius: 'var(--r-sm)', fontSize: 12, color: '#fff', display: 'flex', alignItems: 'center', gap: 6,
            backdropFilter: 'blur(4px)', border: 'none', cursor: 'pointer'
          }}><Camera size={14} /> Edit Cover</button>
        )}
        <input ref={coverRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleCoverChange} />
      </div>

      <div className="container" style={{ marginTop: -80, position: 'relative', zIndex: 10 }}>
        {/* Pro Card */}
        <div className="profile-header pro-card" style={{ textAlign: 'center' }}>
          <div style={{ position: 'relative', display: 'inline-block', marginBottom: 16 }}>
            <div className="highlight-pulse" style={{ borderRadius: '50%', padding: 3 }}>
              <img src={profile.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.full_name)}&background=162040&color=3d8bff&size=200`}
                className="avatar" style={{ width: 120, height: 120, border: '4px solid var(--surface)', boxShadow: '0 0 30px rgba(61,139,255,0.15)' }} alt={profile.full_name} />
            </div>
            {isMe && (
              <button onClick={() => avatarRef.current.click()} style={{
                position: 'absolute', bottom: 6, right: 6, width: 32, height: 32, borderRadius: '50%',
                background: 'var(--primary)', border: '3px solid var(--surface)', display: 'flex', alignItems: 'center',
                justifyContent: 'center', cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.4)', zIndex: 5
              }}><Camera size={14} color="#fff" /></button>
            )}
            <input ref={avatarRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />
          </div>

          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 6 }}>
              <h2 style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.02em' }}>{profile.full_name}</h2>
              {profile.is_verified && <BadgeCheck size={22} color="var(--primary)" />}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 12 }}>
              <span style={{ color: 'var(--cyan)', fontWeight: 700, fontSize: 14 }}>@{profile.username}</span>
              <div style={{ height: 4, width: 4, borderRadius: '50%', background: 'var(--text-3)' }} />
              <span className="badge badge-blue">{roleLabel[profile.role] || 'Member'}</span>
              {profile.athlete_profile?.sport_category && <span className="badge badge-gold">{profile.athlete_profile.sport_category}</span>}
            </div>
            {profile.bio && <p style={{ fontSize: 14, color: 'var(--text-2)', maxWidth: 480, margin: '0 auto 12px', lineHeight: 1.6 }}>{profile.bio}</p>}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20, fontSize: 13, color: 'var(--text-3)' }}>
              {profile.location && <span><MapPin size={14} style={{ verticalAlign: 'middle', marginRight: 4, color: 'var(--cyan)' }} />{profile.location}</span>}
              {profile.website && (
                <a href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`}
                  target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Globe size={14} /> {profile.website.replace(/^https?:\/\//, '')}
                </a>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            {isMe ? (
              <>
                <button onClick={() => setEditOpen(true)} className="btn btn-primary" style={{ height: 42, padding: '0 28px', borderRadius: 12, fontWeight: 700 }}>
                  Edit Profile
                </button>
                <Link to="/settings" className="btn btn-outline" style={{ width: 42, height: 42, borderRadius: 12, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Settings size={20} />
                </Link>
              </>
            ) : (
              <>
                <button onClick={toggleFollow} className={`btn ${profile.is_following ? 'btn-outline' : 'btn-primary'}`}
                  style={{ height: 42, padding: '0 24px', borderRadius: 12, fontWeight: 700 }}>
                  {profile.is_following ? <><UserMinus size={16} /> Unfollow</> : <><UserPlus size={16} /> Follow</>}
                </button>
                <Link to="/messages" className="btn btn-outline" style={{ width: 42, height: 42, borderRadius: 12, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <MessageCircle size={20} />
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'flex', gap: 12, padding: '24px 0 16px', overflowX: 'auto', scrollbarWidth: 'none' }}>
          {[
            { label: 'Posts', value: profile.post_count || 0 },
            { label: 'Followers', value: profile.follower_count || 0, type: 'followers', clickable: true },
            { label: 'Following', value: profile.following_count || 0, type: 'following', clickable: true },
          ].map(stat => (
            <div key={stat.label} className="metric-chip" onClick={() => stat.clickable && fetchList(stat.type)}
              style={{ cursor: stat.clickable ? 'pointer' : 'default', flex: 1 }}>
              <div className="metric-value">{typeof stat.value === 'number' ? stat.value.toLocaleString() : stat.value}</div>
              <div className="metric-label">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 0, marginBottom: 20, borderBottom: '1px solid var(--border)' }}>
          {[
            { key: 'posts', label: 'Posts', icon: <Grid3X3 size={15} /> },
            { key: 'mentors', label: 'Mentors', icon: <Users size={15} /> },
            { key: 'about', label: 'Pro Specs', icon: <BarChart3 size={15} /> },
          ].map(t => (
            <button key={t.key} onClick={() => setTab(t.key)} style={{
              flex: 1, padding: '12px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              fontSize: 13, fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer',
              color: tab === t.key ? 'var(--text)' : 'var(--text-3)',
              borderBottom: `3px solid ${tab === t.key ? 'var(--primary)' : 'transparent'}`,
              transition: 'all 0.2s', marginBottom: -1,
            }}>{t.icon} {t.label}</button>
          ))}
        </div>

        {/* Posts Tab */}
        {tab === 'posts' && (
          <div>
            {isMe && (
              <div className="pro-card" style={{ marginBottom: 20, padding: 16, cursor: 'pointer' }} onClick={() => navigate('/create-post')}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <img src={me?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(me?.full_name || 'U')}&background=162040&color=3d8bff&size=80`}
                    className="avatar" style={{ width: 40, height: 40 }} alt="" />
                  <div style={{ flex: 1, padding: '10px 16px', borderRadius: 20, background: 'var(--surface)', color: 'var(--text-3)', fontSize: 14 }}>
                    Share an update, achievement, or highlight...
                  </div>
                </div>
              </div>
            )}
            {posts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '50px 0', color: 'var(--text-3)', fontSize: 14 }}>
                {isMe ? "You haven't posted yet. Share something!" : 'No posts yet.'}
              </div>
            ) : (
              posts.map(p => <PostCard key={p.id} post={p} currentUserId={me?.id} onDelete={pid => setPosts(prev => prev.filter(x => x.id !== pid))} onUpdate={handlePostUpdate} />)
            )}
          </div>
        )}

        {/* Mentors Tab */}
        {tab === 'mentors' && (
          <div>
            {mentorsLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}><span className="spinner" style={{ width: 28, height: 28 }} /></div>
            ) : mentors.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '50px 0', color: 'var(--text-3)', fontSize: 14 }}>
                {isMe ? "You aren't following anyone yet." : 'No mentors yet.'}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {mentors.map(u => (
                  <Link key={u.id} to={`/profile/${u.username}`}
                    className="pro-card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px', textDecoration: 'none', color: 'inherit' }}>
                    <img src={u.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.full_name)}&background=162040&color=3d8bff&size=100`}
                      alt={u.username} style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>{u.full_name}</span>
                        {u.is_verified && <BadgeCheck size={14} color="var(--primary)" />}
                      </div>
                      <span style={{ fontSize: 13, color: 'var(--cyan)' }}>@{u.username}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-3)' }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>{u.follower_count || 0}</div>
                        <div>Followers</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>{u.following_count || 0}</div>
                        <div>Following</div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Pro Specs Tab */}
        {tab === 'about' && (
          <div>
            {/* Achievements & Tournaments */}
            <div className="pro-card" style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                <h3 style={{ fontSize: 14, fontWeight: 800, color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
                  Achievements & Tournaments
                </h3>
                {isMe && (
                  <button onClick={() => setAchModal({ mode: 'add' })} className="btn btn-primary" style={{ height: 30, padding: '0 12px', fontSize: 12, borderRadius: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Plus size={14} /> Add
                  </button>
                )}
              </div>

              {achievements.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-3)', fontSize: 13 }}>
                  No achievements added yet.{isMe && ' Click "Add" to get started.'}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {achievements.map((a, i) => (
                    <div key={a.id || i} style={{
                      display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px',
                      background: 'rgba(61,139,255,0.04)', borderRadius: 12, border: '1px solid var(--border)',
                    }}>
                      <div style={{ color: i === 0 ? 'var(--gold)' : i === 1 ? 'var(--cyan)' : 'var(--text-3)' }}>
                        <Trophy size={18} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{a.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>
                          {[a.organization, a.date].filter(Boolean).join(' • ')}
                        </div>
                        {a.description && <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 4 }}>{a.description}</div>}
                      </div>
                      {a.place && (
                        <span style={{
                          fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 8, whiteSpace: 'nowrap',
                          background: i === 0 ? 'rgba(251,191,36,0.12)' : 'rgba(0,212,255,0.08)',
                          color: i === 0 ? 'var(--gold)' : 'var(--cyan)',
                        }}>{a.place}</span>
                      )}
                      {isMe && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button onClick={() => setAchModal({ mode: 'edit', data: a })} style={{ background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', padding: 4 }}><Edit2 size={14} /></button>
                          <button onClick={() => handleDeleteAchievement(a.id)} style={{ background: 'none', border: 'none', color: 'var(--plasma)', cursor: 'pointer', padding: 4 }}><Trash2 size={14} /></button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Achievement Add/Edit Modal */}
      {achModal && <AchievementModal achModal={achModal} onClose={() => setAchModal(null)} onSave={handleSaveAchievement} />}

      {/* Edit Profile Modal */}
      {editOpen && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setEditOpen(false)}>
          <div className="modal" style={{ maxWidth: 600 }}>
            <div className="modal-handle" />
            <div style={{ padding: '0 24px 32px' }}>
              <h3 style={{ fontSize: '1.2rem', marginBottom: 20 }}>Edit Profile</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, maxHeight: '60vh', overflowY: 'auto', padding: 4 }}>
                <div style={{ gridColumn: 'span 2' }}><h4 style={{ fontSize: 13, color: 'var(--primary)', marginBottom: 12, textTransform: 'uppercase' }}>Basic Information</h4></div>
                <div className="form-group"><label className="form-label">Full Name</label><input value={editForm.full_name || ''} onChange={e => setEditForm(p => ({ ...p, full_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Location</label><input value={editForm.location || ''} onChange={e => setEditForm(p => ({ ...p, location: e.target.value }))} /></div>
                <div className="form-group" style={{ gridColumn: 'span 2' }}><label className="form-label">Bio</label><textarea value={editForm.bio || ''} onChange={e => setEditForm(p => ({ ...p, bio: e.target.value }))} rows={3} /></div>
                <div className="form-group" style={{ gridColumn: 'span 2' }}><label className="form-label">Website</label><input value={editForm.website || ''} onChange={e => setEditForm(p => ({ ...p, website: e.target.value }))} /></div>
                {profile.role === 'athlete' && (
                  <>
                    <div style={{ gridColumn: 'span 2', marginTop: 12 }}><h4 style={{ fontSize: 13, color: 'var(--primary)', marginBottom: 12, textTransform: 'uppercase' }}>Athlete Specifics</h4></div>
                    <div className="form-group"><label className="form-label">Team</label><input value={editForm.athlete?.team || ''} onChange={e => setEditForm(p => ({ ...p, athlete: { ...p.athlete, team: e.target.value } }))} /></div>
                    <div className="form-group"><label className="form-label">Position</label><input value={editForm.athlete?.position || ''} onChange={e => setEditForm(p => ({ ...p, athlete: { ...p.athlete, position: e.target.value } }))} /></div>
                    <div className="form-group"><label className="form-label">Height</label><input value={editForm.athlete?.height || ''} onChange={e => setEditForm(p => ({ ...p, athlete: { ...p.athlete, height: e.target.value } }))} /></div>
                    <div className="form-group"><label className="form-label">Weight</label><input value={editForm.athlete?.weight || ''} onChange={e => setEditForm(p => ({ ...p, athlete: { ...p.athlete, weight: e.target.value } }))} /></div>
                    <div className="form-group"><label className="form-label">Date of Birth</label><input type="date" value={editForm.athlete?.date_of_birth ? editForm.athlete.date_of_birth.substring(0, 10) : ''} onChange={e => setEditForm(p => ({ ...p, athlete: { ...p.athlete, date_of_birth: e.target.value } }))} /></div>
                    <div className="form-group"><label className="form-label">Pro Career Start</label><input type="date" value={editForm.athlete?.career_start ? editForm.athlete.career_start.substring(0, 10) : ''} onChange={e => setEditForm(p => ({ ...p, athlete: { ...p.athlete, career_start: e.target.value } }))} /></div>
                  </>
                )}
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
                <button onClick={() => setEditOpen(false)} className="btn btn-outline" style={{ flex: 1 }}>Cancel</button>
                <button onClick={handleSaveEdit} disabled={saving} className="btn btn-primary" style={{ flex: 2 }}>
                  {saving ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Follower/Following Modal */}
      {listModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setListModal(null)}>
          <div className="modal" style={{ maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-handle" />
            <div style={{ padding: '0 20px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <h3 style={{ fontSize: '1.1rem', margin: 0 }}>{listModal.title}</h3>
              <button onClick={() => setListModal(null)} style={{ background: 'none', border: 'none', color: 'var(--text-2)', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ padding: '12px 20px', overflowY: 'auto', flex: 1 }}>
              {listLoading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}><span className="spinner" style={{ width: 28, height: 28 }} /></div>
              ) : listData.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-3)', fontSize: 14 }}>No {listModal.title.toLowerCase()} yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {listData.map(u => (
                    <Link key={u.id} to={`/profile/${u.username}`} onClick={() => setListModal(null)}
                      style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', color: 'inherit' }}>
                      <img src={u.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.full_name)}&background=162040&color=3d8bff&size=100`}
                        alt={u.username} style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }} />
                      <div style={{ flex: 1 }}>
                        <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>{u.full_name}</span>
                        <div style={{ fontSize: 13, color: 'var(--cyan)' }}>@{u.username}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Achievement Add/Edit Modal Component
function AchievementModal({ achModal, onClose, onSave }) {
  const [form, setForm] = useState(achModal.data || { title: '', place: '', organization: '', date: '', description: '' });
  const handleSubmit = (e) => { e.preventDefault(); onSave(form); };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 480 }}>
        <div className="modal-handle" />
        <div style={{ padding: '0 24px 28px' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: 20 }}>{achModal.mode === 'add' ? 'Add' : 'Edit'} Achievement</h3>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group"><label className="form-label">Title *</label><input required value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. State Championship 2024" /></div>
              <div className="form-group"><label className="form-label">Place / Result</label><input value={form.place || ''} onChange={e => setForm(p => ({ ...p, place: e.target.value }))} placeholder="e.g. 1st Place" /></div>
              <div className="form-group"><label className="form-label">Organization</label><input value={form.organization || ''} onChange={e => setForm(p => ({ ...p, organization: e.target.value }))} placeholder="e.g. National Sports Council" /></div>
              <div className="form-group"><label className="form-label">Date</label><input type="date" value={form.date || ''} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea value={form.description || ''} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={2} placeholder="Brief description..." /></div>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
              <button type="button" onClick={onClose} className="btn btn-outline" style={{ flex: 1 }}>Cancel</button>
              <button type="submit" className="btn btn-primary" style={{ flex: 2 }}>Save</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
