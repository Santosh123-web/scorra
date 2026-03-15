import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Send, MessageCircle, Search } from 'lucide-react';
import { io } from 'socket.io-client';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

let socket;

const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 3600) return `${Math.floor(s/60)}m`;
  if (s < 86400) return `${Math.floor(s/3600)}h`;
  return new Date(d).toLocaleDateString();
};

export default function Messages() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const messagesEnd = useRef(null);
  const typingTimer = useRef(null);

  useEffect(() => {
    // Connect socket
    socket = io(import.meta.env.VITE_API_URL?.replace('/api', '') || '', { withCredentials: true });
    socket.emit('user:online', user?.id);

    socket.on('message:receive', (msg) => {
      setMessages(prev => [...prev, msg]);
    });
    socket.on('typing:start', ({ userId }) => { if (userId !== user?.id) setTyping(true); });
    socket.on('typing:stop', ({ userId }) => { if (userId !== user?.id) setTyping(false); });

    return () => socket?.disconnect();
  }, [user]);

  useEffect(() => {
    const load = async () => {
      try { const { data } = await api.get('/messages/conversations'); setConversations(data); }
      catch {}
      setLoadingConvs(false);
    };
    load();
  }, []);

  useEffect(() => {
    if (active) {
      socket?.emit('join:conversation', active.id);
      const loadMsgs = async () => {
        try { const { data } = await api.get(`/messages/conversations/${active.id}/messages`); setMessages(data); }
        catch {}
      };
      loadMsgs();
    }
  }, [active]);

  useEffect(() => { messagesEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  useEffect(() => {
    if (!search.trim()) { setSearchResults([]); return; }
    const t = setTimeout(async () => {
      try { const { data } = await api.get(`/users/search?q=${encodeURIComponent(search)}`); setSearchResults(data.slice(0, 6)); }
      catch {}
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const startConversation = async (otherUser) => {
    try {
      const { data } = await api.post('/messages/conversations', { otherId: otherUser.id });
      const withUser = user?.id === data.participant_one
        ? { ...data, other: { id: otherUser.id, username: otherUser.username, full_name: otherUser.full_name, avatar_url: otherUser.avatar_url } }
        : data;
      setActive(withUser);
      setSearch('');
      setSearchResults([]);
    } catch {}
  };

  const sendMessage = async () => {
    if (!input.trim() || !active) return;
    const text = input;
    setInput('');
    socket?.emit('typing:stop', { conversationId: active.id, userId: user?.id });
    try { await api.post(`/messages/conversations/${active.id}/messages`, { content: text }); }
    catch {}
  };

  const handleInputChange = (val) => {
    setInput(val);
    socket?.emit('typing:start', { conversationId: active?.id, userId: user?.id });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => socket?.emit('typing:stop', { conversationId: active?.id, userId: user?.id }), 1500);
  };

  const getOtherParticipant = (conv) => {
    const isP1 = user?.id === conv.participant_one;
    return { username: isP1 ? conv.p2_username : conv.p1_username, full_name: isP1 ? conv.p2_name : conv.p1_name, avatar_url: isP1 ? conv.p2_avatar : conv.p1_avatar };
  };

  return (
    <div className="page" style={{ paddingBottom: 0 }}>
      <div style={{ display: 'flex', height: 'calc(100vh - 64px)', overflow: 'hidden' }}>
        {/* Sidebar — conversations list */}
        <div style={{
          width: active ? 0 : '100%', maxWidth: 380,
          borderRight: '1px solid var(--border)',
          display: 'flex', flexDirection: 'column',
          transition: 'width 0.2s', overflow: 'hidden', flexShrink: 0,
        }} className="conv-list">
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: '1rem', marginBottom: 10 }}>Messages</h3>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
              <input placeholder="Search or start new chat…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 36, fontSize: 13 }} />
            </div>
            {searchResults.length > 0 && (
              <div style={{ marginTop: 8, background: 'var(--bg3)', borderRadius: 10, border: '1px solid var(--border2)', overflow: 'hidden' }}>
                {searchResults.map(u => (
                  <button key={u.id} onClick={() => startConversation(u)}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', width: '100%', background: 'none', border: 'none', cursor: 'pointer', borderBottom: '1px solid var(--border)' }}>
                    <img src={u.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.full_name)}&background=162040&color=3d8bff`}
                      className="avatar" style={{ width: 32, height: 32 }} alt="" />
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{u.full_name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-3)' }}>@{u.username}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {loadingConvs ? (
              <div style={{ textAlign: 'center', padding: 30 }}><span className="spinner" /></div>
            ) : conversations.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-3)', fontSize: 13 }}>
                <MessageCircle size={32} style={{ margin: '0 auto 10px', display: 'block' }} />
                Start a conversation by searching above
              </div>
            ) : conversations.map(conv => {
              const other = getOtherParticipant(conv);
              return (
                <button key={conv.id} onClick={() => setActive({ ...conv, other })}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', width: '100%',
                    background: active?.id === conv.id ? 'var(--surface)' : 'none', border: 'none',
                    cursor: 'pointer', borderBottom: '1px solid var(--border)', textAlign: 'left',
                    transition: 'background 0.15s',
                  }}>
                  <img src={other.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(other.full_name || 'U')}&background=162040&color=3d8bff`}
                    className="avatar" style={{ width: 44, height: 44 }} alt="" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 2 }}>{other.full_name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {conv.last_message_content || 'No messages yet'}
                    </div>
                  </div>
                  {conv.last_message_time && <span style={{ fontSize: 10, color: 'var(--text-3)', flexShrink: 0 }}>{timeAgo(conv.last_message_time)}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chat panel */}
        {active && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            {/* Chat header */}
            <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <button onClick={() => setActive(null)} style={{ color: 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                <ArrowLeft size={20} />
              </button>
              <img src={active.other?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(active.other?.full_name || 'U')}&background=162040&color=3d8bff`}
                className="avatar" style={{ width: 36, height: 36 }} alt="" />
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{active.other?.full_name}</div>
                {typing && <div style={{ fontSize: 11, color: 'var(--green)' }}>typing…</div>}
              </div>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {messages.map((m, i) => {
                const mine = m.sender_id === user?.id;
                return (
                  <div key={m.id || i} style={{ display: 'flex', justifyContent: mine ? 'flex-end' : 'flex-start' }}>
                    <div style={{
                      maxWidth: '72%', padding: '9px 14px', borderRadius: mine ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                      background: mine ? 'var(--primary)' : 'var(--surface)',
                      color: mine ? '#fff' : 'var(--text)',
                      fontSize: 14, lineHeight: 1.5,
                    }}>
                      {m.content}
                      <div style={{ fontSize: 10, color: mine ? 'rgba(255,255,255,0.6)' : 'var(--text-3)', marginTop: 3, textAlign: 'right' }}>
                        {timeAgo(m.created_at)}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEnd} />
            </div>

            {/* Input */}
            <div style={{ padding: '12px 14px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center' }}>
              <input placeholder="Type a message…" value={input}
                onChange={e => handleInputChange(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), sendMessage())}
                style={{ flex: 1, borderRadius: 22, padding: '10px 16px', fontSize: 14 }}
              />
              <button onClick={sendMessage} disabled={!input.trim()}
                style={{
                  width: 40, height: 40, borderRadius: '50%', background: input.trim() ? 'var(--primary)' : 'var(--surface2)',
                  border: 'none', cursor: input.trim() ? 'pointer' : 'default',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'background 0.2s',
                }}>
                <Send size={16} color={input.trim() ? '#fff' : 'var(--text-3)'} />
              </button>
            </div>
          </div>
        )}

        {!active && (
          <div style={{ flex: 1, display: 'none' }} />
        )}
      </div>
    </div>
  );
}
