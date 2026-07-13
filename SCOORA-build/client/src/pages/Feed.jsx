import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Users } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';

export default function Feed() {
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const { user } = useAuth();
  const observer = useRef(null);
  const lastRef = useRef(null);

  useEffect(() => {
    const loadAnime = async () => {
      const anime = (await import('https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.es.js')).default;
      anime({ targets: '.feed-header', translateY: [-12, 0], opacity: [0, 1], duration: 500, easing: 'easeOutExpo' });
    };
    loadAnime();
  }, []);

  const fetchPosts = useCallback(async (pg) => {
    if (loading) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/posts/feed?page=${pg}&limit=10`);
      if (pg === 1) setPosts(data);
      else setPosts(prev => [...prev, ...data]);
      setHasMore(data.length === 10);
    } catch (err) {
      console.error('Failed to fetch posts:', err);
      setHasMore(false); // Stop trying if it fails
    }
    setLoading(false);
  }, [loading]);

  useEffect(() => { fetchPosts(1); }, []);

  useEffect(() => {
    const fetchSuggestions = async () => {
      try { const { data } = await api.get('/users/suggestions'); setSuggestions(data.slice(0, 5)); }
      catch {}
    };
    fetchSuggestions();
  }, []);

  // Infinite scroll
  useEffect(() => {
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore && !loading) {
        setPage(p => { fetchPosts(p + 1); return p + 1; });
      }
    });
    if (lastRef.current) observer.current.observe(lastRef.current);
    return () => observer.current?.disconnect();
  }, [hasMore, loading]);

  const animateNewPost = async () => {
    const anime = (await import('https://cdn.jsdelivr.net/npm/animejs@3.2.2/lib/anime.es.js')).default;
    anime({ targets: '.post-card:first-child', translateY: [-16, 0], opacity: [0, 1], duration: 400, easing: 'easeOutExpo' });
  };

  const handleDelete = (id) => setPosts(prev => prev.filter(p => p.id !== id));

  const follow = async (userId) => {
    try {
      await api.post(`/users/${userId}/follow`);
      setSuggestions(prev => prev.filter(s => s.id !== userId));
    } catch {}
  };

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div className="feed-header" style={{ padding: '16px 0', marginBottom: 4, opacity: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h2 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 7 }}>
                <Sparkles size={18} color="var(--cyan)" /> For You
              </h2>
              <p style={{ color: 'var(--text-3)', fontSize: 12, marginTop: 2 }}>Latest from people you follow</p>
            </div>
          </div>
        </div>

        {/* Suggestions strip */}
        {suggestions.length > 0 && (
          <div style={{ marginBottom: 16, overflowX: 'auto', paddingBottom: 4 }}>
            <div style={{ display: 'flex', gap: 10, width: 'max-content' }}>
              {suggestions.map(s => (
                <div key={s.id} style={{
                  background: 'var(--bg2)', border: '1px solid var(--border)',
                  borderRadius: 'var(--r-md)', padding: '12px 14px', textAlign: 'center', minWidth: 110,
                }}>
                  <img src={s.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(s.full_name)}&background=162040&color=3d8bff`}
                    className="avatar" style={{ width: 44, height: 44, margin: '0 auto 6px' }} alt="" />
                  <div style={{ fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 90 }}>{s.full_name}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-3)', marginBottom: 8 }}>@{s.username}</div>
                  <button onClick={() => follow(s.id)} className="btn btn-primary"
                    style={{ fontSize: 11, padding: '4px 12px', borderRadius: 20 }}>Follow</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Posts */}
        {posts.map((post, i) => (
          <PostCard key={post.id} post={post} currentUserId={user?.id} onDelete={handleDelete} />
        ))}

        {/* Empty state */}
        {!loading && posts.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <Users size={40} color="var(--text-3)" style={{ margin: '0 auto 12px' }} />
            <p style={{ color: 'var(--text-2)', fontWeight: 600 }}>Your feed is empty</p>
            <p style={{ color: 'var(--text-3)', fontSize: 13, marginTop: 4 }}>Follow some athletes to see their posts here</p>
            <Link to="/explore" className="btn btn-primary" style={{ display: 'inline-flex', marginTop: 16 }}>Explore Athletes</Link>
          </div>
        )}

        {loading && (
          <div style={{ textAlign: 'center', padding: '20px' }}>
            <span className="spinner" />
          </div>
        )}
        <div ref={lastRef} style={{ height: 1 }} />
      </div>
    </div>
  );
}
