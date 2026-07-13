import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Bookmark, Share2, MoreHorizontal, BadgeCheck, Edit2, X, Check } from 'lucide-react';
import api from '../utils/api';

const timeAgo = (date) => {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s/60)}m`;
  if (s < 86400) return `${Math.floor(s/3600)}h`;
  return `${Math.floor(s/86400)}d`;
};

export default function PostCard({ post, currentUserId, onDelete, onUpdate }) {
  const [liked, setLiked] = useState(post.is_liked);
  const [likeCount, setLikeCount] = useState(post.like_count || 0);
  const [saved, setSaved] = useState(post.is_saved);
  const [showOptions, setShowOptions] = useState(false);

  // Edit mode
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content || '');
  const [editSaving, setEditSaving] = useState(false);

  const handleLike = async () => {
    setLiked(l => !l);
    setLikeCount(c => liked ? c - 1 : c + 1);
    try { await api.post(`/posts/${post.id}/like`); }
    catch { setLiked(l => !l); setLikeCount(c => liked ? c + 1 : c - 1); }
  };

  const handleSave = async () => {
    setSaved(s => !s);
    try { await api.post(`/posts/${post.id}/save`); }
    catch { setSaved(s => !s); }
  };

  const handleShare = async () => {
    try {
      await navigator.share({ title: `${post.full_name} on Scorra`, text: post.content, url: window.location.href });
    } catch { navigator.clipboard?.writeText(window.location.href); }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this post?')) return;
    try { await api.delete(`/posts/${post.id}`); onDelete?.(post.id); }
    catch {}
    setShowOptions(false);
  };

  const handleEdit = () => {
    setEditing(true);
    setEditContent(post.content || '');
    setShowOptions(false);
  };

  const handleEditSave = async () => {
    setEditSaving(true);
    try {
      const { data } = await api.put(`/posts/${post.id}`, { content: editContent });
      onUpdate?.(post.id, data);
      setEditing(false);
    } catch {}
    finally { setEditSaving(false); }
  };

  const handleEditCancel = () => {
    setEditing(false);
    setEditContent(post.content || '');
  };

  const media = Array.isArray(post.media) ? post.media.filter(m => m?.media_url) : [];
  const roleBadge = { athlete: { label: 'Athlete', color: 'var(--cyan)' }, coach: { label: 'Coach', color: 'var(--gold)' }, sponsor: { label: 'Sponsor', color: 'var(--plasma)' } };

  return (
    <div className="post-card" style={{ marginBottom: 12, transition: 'border-color 0.2s' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '14px 16px', gap: 10 }}>
        <Link to={`/profile/${post.username}`}>
          <img src={post.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(post.full_name)}&background=162040&color=3d8bff&size=80`}
            className="avatar" style={{ width: 40, height: 40 }} alt="" />
        </Link>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Link to={`/profile/${post.username}`} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ fontWeight: 600, fontSize: 14 }}>{post.full_name}</span>
            {post.is_verified && <BadgeCheck size={14} color="var(--primary)" />}
            {post.role && roleBadge[post.role] && (
              <span style={{ fontSize: 10, padding: '1px 7px', borderRadius: 20, background: `${roleBadge[post.role].color}18`, color: roleBadge[post.role].color, fontWeight: 500 }}>
                {roleBadge[post.role].label}
              </span>
            )}
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 1 }}>
            <span style={{ color: 'var(--cyan)', fontSize: 12, fontWeight: 500 }}>@{post.username}</span>
            <span style={{ color: 'var(--border2)', fontSize: 10 }}>·</span>
            <span style={{ color: 'var(--text-3)', fontSize: 12 }}>{timeAgo(post.created_at)}</span>
            {post.updated_at && post.updated_at !== post.created_at && (
              <span style={{ color: 'var(--text-3)', fontSize: 10, fontStyle: 'italic' }}>(edited)</span>
            )}
          </div>
        </div>
        <div style={{ position: 'relative' }}>
          <button className="btn-ghost" onClick={() => setShowOptions(s => !s)} style={{ padding: 6, borderRadius: 8 }}>
            <MoreHorizontal size={18} color="var(--text-3)" />
          </button>
          {showOptions && (
            <div style={{
              position: 'absolute', right: 0, top: '100%', zIndex: 10,
              background: 'var(--bg3)', border: '1px solid var(--border2)',
              borderRadius: 12, padding: 6, minWidth: 140, boxShadow: 'var(--shadow-card)',
            }}>
              {currentUserId === post.user_id && (
                <>
                  <button onClick={handleEdit} style={{
                    display: 'flex', width: '100%', alignItems: 'center', gap: 8, textAlign: 'left',
                    padding: '8px 12px', borderRadius: 8, fontSize: 13,
                    color: 'var(--text-2)', background: 'none', border: 'none', cursor: 'pointer',
                  }}><Edit2 size={14} /> Edit post</button>
                  <button onClick={handleDelete} style={{
                    display: 'block', width: '100%', textAlign: 'left',
                    padding: '8px 12px', borderRadius: 8, fontSize: 13,
                    color: 'var(--plasma)', background: 'none', border: 'none', cursor: 'pointer',
                  }}>Delete post</button>
                </>
              )}
              <button onClick={() => { navigator.clipboard?.writeText(window.location.origin + '/post/' + post.id); setShowOptions(false); }}
                style={{ display: 'block', width: '100%', textAlign: 'left', padding: '8px 12px', borderRadius: 8, fontSize: 13, color: 'var(--text-2)', background: 'none', border: 'none', cursor: 'pointer' }}>
                Copy link
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Content (normal or edit mode) */}
      {editing ? (
        <div style={{ padding: '0 16px 12px' }}>
          <textarea
            value={editContent}
            onChange={e => setEditContent(e.target.value)}
            style={{ width: '100%', minHeight: 80, border: '1px solid var(--border2)', background: 'var(--surface)', borderRadius: 8, padding: 10, fontSize: 14, color: 'var(--text)', resize: 'none', outline: 'none', fontFamily: 'inherit' }}
          />
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
            <button onClick={handleEditCancel} className="btn btn-outline" style={{ height: 30, padding: '0 12px', fontSize: 12, borderRadius: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
              <X size={14} /> Cancel
            </button>
            <button onClick={handleEditSave} disabled={editSaving} className="btn btn-primary" style={{ height: 30, padding: '0 12px', fontSize: 12, borderRadius: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
              {editSaving ? <span className="spinner" style={{ width: 12, height: 12, borderWidth: 2 }} /> : <><Check size={14} /> Save</>}
            </button>
          </div>
        </div>
      ) : post.content ? (
        <p style={{ padding: '0 16px 12px', fontSize: 14, lineHeight: 1.6, color: 'var(--text)' }}>
          {post.content}
        </p>
      ) : null}

      {/* Media */}
      {media.length > 0 && (
        <div style={{
          display: media.length > 1 ? 'grid' : 'block',
          gridTemplateColumns: media.length === 2 ? '1fr 1fr' : media.length >= 3 ? '1fr 1fr' : undefined,
          gap: 2, overflow: 'hidden',
        }}>
          {media.slice(0, 4).map((m, i) => (
            m.media_type === 'video' ? (
              <video key={i} src={m.media_url} controls style={{ width: '100%', maxHeight: 400, objectFit: 'cover', display: 'block' }} />
            ) : (
              <img key={i} src={m.media_url} alt="" style={{
                width: '100%', display: 'block', objectFit: 'cover',
                maxHeight: media.length === 1 ? 480 : 240,
                filter: media.length > 4 && i === 3 ? 'brightness(0.5)' : 'none',
              }} />
            )
          ))}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '10px 12px', gap: 4, borderTop: media.length > 0 ? '1px solid var(--border)' : 'none' }}>
        <button onClick={handleLike} style={{
          display: 'flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 8,
          color: liked ? 'var(--plasma)' : 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer', transition: 'all 0.15s',
        }}>
          <Heart size={18} fill={liked ? 'currentColor' : 'none'} strokeWidth={liked ? 0 : 1.5} />
          {likeCount > 0 && <span style={{ fontSize: 13 }}>{likeCount}</span>}
        </button>
        <button style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 8, color: 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer' }}>
          <MessageCircle size={18} strokeWidth={1.5} />
          {post.comment_count > 0 && <span style={{ fontSize: 13 }}>{post.comment_count}</span>}
        </button>
        <button onClick={handleShare} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 8, color: 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer' }}>
          <Share2 size={18} strokeWidth={1.5} />
        </button>
        <div style={{ flex: 1 }} />
        <button onClick={handleSave} style={{
          display: 'flex', alignItems: 'center', gap: 5, padding: '6px 10px', borderRadius: 8,
          color: saved ? 'var(--primary)' : 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer',
        }}>
          <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} strokeWidth={saved ? 0 : 1.5} />
        </button>
      </div>
    </div>
  );
}
