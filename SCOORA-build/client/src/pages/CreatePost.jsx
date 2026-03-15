import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, ImagePlus, Video, X, Send, SwitchCamera } from 'lucide-react';
import api from '../utils/api';
import { useToast } from '../hooks/useToast';

export default function CreatePost() {
  const [content, setContent] = useState('');
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState('environment');
  const [stream, setStream] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef();
  const videoRef = useRef();
  const canvasRef = useRef();
  const navigate = useNavigate();
  const { toast, ToastContainer } = useToast();

  const openCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: false });
      setStream(s);
      setCameraOpen(true);
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = s; }, 100);
    } catch {
      toast('Camera access denied', 'error');
    }
  };

  const closeCamera = () => {
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
    setCameraOpen(false);
  };

  const flipCamera = async () => {
    const newMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(newMode);
    stream?.getTracks().forEach(t => t.stop());
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: newMode } });
    setStream(s);
    if (videoRef.current) videoRef.current.srcObject = s;
  };

  const capturePhoto = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    canvas.toBlob(blob => {
      const file = new File([blob], `photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
      addFiles([file]);
      closeCamera();
    }, 'image/jpeg', 0.9);
  };

  const addFiles = useCallback((newFiles) => {
    const valid = Array.from(newFiles).filter(f => f.size < 52 * 1024 * 1024);
    setFiles(prev => [...prev, ...valid]);
    valid.forEach(f => {
      const url = URL.createObjectURL(f);
      setPreviews(prev => [...prev, { url, type: f.type.startsWith('video') ? 'video' : 'image' }]);
    });
  }, []);

  const removeFile = (i) => {
    URL.revokeObjectURL(previews[i].url);
    setFiles(prev => prev.filter((_, idx) => idx !== i));
    setPreviews(prev => prev.filter((_, idx) => idx !== i));
  };

  const handleSubmit = async () => {
    if (!content.trim() && files.length === 0) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('content', content);
      files.forEach(f => formData.append('media', f));
      await api.post('/posts', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast('Post created!', 'success');
      setTimeout(() => navigate('/'), 800);
    } catch (err) {
      toast(err.response?.data?.error || 'Failed to create post', 'error');
    } finally { setLoading(false); }
  };

  return (
    <div className="page">
      <ToastContainer />
      <div className="container">
        <div style={{ padding: '16px 0', marginBottom: 8 }}>
          <h2 style={{ fontSize: '1.1rem' }}>Create Post</h2>
        </div>

        {/* Camera modal */}
        {cameraOpen && (
          <div className="modal-overlay" style={{ zIndex: 2000 }} onClick={e => e.target === e.currentTarget && closeCamera()}>
            <div style={{ position: 'relative', width: '100%', maxWidth: 480, background: '#000', borderRadius: 'var(--r-xl) var(--r-xl) 0 0', overflow: 'hidden' }}>
              <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', display: 'block', maxHeight: '60vh', objectFit: 'cover' }} />
              <canvas ref={canvasRef} style={{ display: 'none' }} />
              <div style={{ position: 'absolute', bottom: 24, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 24, padding: '0 24px' }}>
                <button onClick={closeCamera} style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid rgba(255,255,255,0.4)', color: '#fff', cursor: 'pointer' }}>
                  <X size={20} />
                </button>
                <button onClick={capturePhoto} style={{ width: 68, height: 68, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '4px solid rgba(255,255,255,0.5)', cursor: 'pointer' }}>
                  <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#fff', border: '2px solid #ccc' }} />
                </button>
                <button onClick={flipCamera} style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid rgba(255,255,255,0.4)', color: '#fff', cursor: 'pointer' }}>
                  <SwitchCamera size={20} />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="card" style={{ padding: '20px' }}>
          <textarea value={content} onChange={e => setContent(e.target.value)}
            placeholder="What's on your mind? Share your training, achievements, or thoughts…"
            style={{ width: '100%', minHeight: 120, border: 'none', background: 'transparent', resize: 'none', fontSize: 15, color: 'var(--text)', outline: 'none', lineHeight: 1.6 }}
          />

          {/* Media previews */}
          {previews.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: previews.length > 1 ? '1fr 1fr' : '1fr', gap: 6, marginTop: 12 }}>
              {previews.map((p, i) => (
                <div key={i} style={{ position: 'relative', borderRadius: 10, overflow: 'hidden' }}>
                  {p.type === 'video'
                    ? <video src={p.url} style={{ width: '100%', maxHeight: 200, objectFit: 'cover', display: 'block' }} controls />
                    : <img src={p.url} alt="" style={{ width: '100%', maxHeight: 200, objectFit: 'cover', display: 'block' }} />}
                  <button onClick={() => removeFile(i)} style={{
                    position: 'absolute', top: 6, right: 6, width: 28, height: 28, borderRadius: '50%',
                    background: 'rgba(0,0,0,0.7)', border: 'none', color: '#fff', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}><X size={14} /></button>
                </div>
              ))}
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--border)', marginTop: 14, paddingTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={openCamera} className="btn btn-outline" style={{ padding: '8px 14px', gap: 6, fontSize: 13 }}>
              <Camera size={16} /> Camera
            </button>
            <button onClick={() => fileRef.current.click()} className="btn btn-outline" style={{ padding: '8px 14px', gap: 6, fontSize: 13 }}>
              <ImagePlus size={16} /> Photo
            </button>
            <button onClick={() => { fileRef.current.accept = 'video/*'; fileRef.current.click(); }} className="btn btn-outline" style={{ padding: '8px 14px', gap: 6, fontSize: 13 }}>
              <Video size={16} /> Video
            </button>
            <input ref={fileRef} type="file" multiple accept="image/*,video/*" style={{ display: 'none' }}
              onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
            <div style={{ flex: 1 }} />
            <button onClick={handleSubmit} disabled={loading || (!content.trim() && files.length === 0)}
              className="btn btn-primary" style={{ padding: '9px 20px', gap: 6, fontSize: 13 }}>
              {loading ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : <><Send size={15} /> Post</>}
            </button>
          </div>
        </div>

        <p style={{ color: 'var(--text-3)', fontSize: 11, textAlign: 'center', marginTop: 12 }}>
          Max file size: 50MB per file
        </p>
      </div>
    </div>
  );
}
