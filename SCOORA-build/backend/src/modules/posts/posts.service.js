const db = require('../../config/database');
const { AppError } = require('../../middleware/errorHandler.middleware');

// ── Create Post ───────────────────────────────────────────────
const createPost = async (userId, { content, post_type = 'text', media = [] }) => {
  const { rows } = await db.query(
    `INSERT INTO posts (user_id, content, post_type) VALUES ($1,$2,$3)
     RETURNING id, user_id, content, post_type, like_count, comment_count, created_at`,
    [userId, content, post_type]
  );
  const post = rows[0];

  if (media && media.length > 0) {
    for (let i = 0; i < media.length; i++) {
      const m = media[i];
      await db.query(
        `INSERT INTO post_media (post_id, media_url, media_type, sort_order) VALUES ($1,$2,$3,$4)`,
        [post.id, m.url, m.type, i]
      );
    }
  }

  await db.query('UPDATE users SET post_count = post_count + 1 WHERE id=$1', [userId]);
  return getPostById(post.id, userId);
};

// ── Get Post By ID ────────────────────────────────────────────
const getPostById = async (postId, currentUserId = null) => {
  const { rows } = await db.query(
    `SELECT p.*, u.username, u.full_name, u.avatar_url, u.is_verified, u.role,
       CASE WHEN l.id IS NOT NULL THEN 1 ELSE 0 END AS is_liked,
       CASE WHEN s.id IS NOT NULL THEN 1 ELSE 0 END AS is_saved,
       (SELECT json_group_array(json_object(
          'id', pm.id, 
          'media_url', pm.media_url, 
          'media_type', pm.media_type, 
          'sort_order', pm.sort_order
        )) FROM post_media pm WHERE pm.post_id = p.id) AS media
     FROM posts p
     JOIN users u ON p.user_id = u.id
     LEFT JOIN likes l ON l.post_id = p.id AND l.user_id = $2
     LEFT JOIN saves s ON s.post_id = p.id AND s.user_id = $2
     WHERE p.id = $1 AND p.is_hidden = 0`,
    [postId, currentUserId]
  );
  if (rows.length === 0) throw new AppError('Post not found', 404);
  const post = rows[0];
  if (typeof post.media === 'string') post.media = JSON.parse(post.media);
  return post;
};

// ── Get Feed ──────────────────────────────────────────────────
const getFeed = async (userId, page = 1, limit = 20) => {
  const offset = (page - 1) * limit;
  const { rows } = await db.query(
    `SELECT p.*, u.username, u.full_name, u.avatar_url, u.is_verified, u.role,
       CASE WHEN l.id IS NOT NULL THEN 1 ELSE 0 END AS is_liked,
       CASE WHEN s.id IS NOT NULL THEN 1 ELSE 0 END AS is_saved,
       (SELECT json_group_array(json_object(
          'id', pm.id, 
          'media_url', pm.media_url, 
          'media_type', pm.media_type, 
          'sort_order', pm.sort_order
        )) FROM post_media pm WHERE pm.post_id = p.id) AS media
     FROM posts p
     JOIN users u ON p.user_id = u.id
     LEFT JOIN likes l ON l.post_id = p.id AND l.user_id = $1
     LEFT JOIN saves s ON s.post_id = p.id AND s.user_id = $1
     WHERE (p.user_id = $1 OR p.user_id IN (SELECT following_id FROM followers WHERE follower_id = $1))
       AND p.is_hidden = 0
     ORDER BY p.created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );
  return rows.map(r => ({ ...r, media: typeof r.media === 'string' ? JSON.parse(r.media) : (r.media || []) }));
};

// ── Explore Posts ─────────────────────────────────────────────
const getExplorePosts = async (userId, page = 1, limit = 20) => {
  const offset = (page - 1) * limit;
  const { rows } = await db.query(
    `SELECT p.*, u.username, u.full_name, u.avatar_url, u.is_verified, u.role,
       CASE WHEN l.id IS NOT NULL THEN 1 ELSE 0 END AS is_liked,
       (SELECT json_group_array(json_object(
          'id', pm.id, 
          'media_url', pm.media_url, 
          'media_type', pm.media_type, 
          'sort_order', pm.sort_order
        )) FROM post_media pm WHERE pm.post_id = p.id) AS media
     FROM posts p
     JOIN users u ON p.user_id = u.id
     LEFT JOIN likes l ON l.post_id = p.id AND l.user_id = $1
     WHERE p.is_hidden = 0
     ORDER BY p.like_count DESC, p.created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );
  return rows.map(r => ({ ...r, media: typeof r.media === 'string' ? JSON.parse(r.media) : (r.media || []) }));
};

// ── Like / Unlike ─────────────────────────────────────────────
const toggleLike = async (userId, postId) => {
  const existing = await db.query('SELECT id FROM likes WHERE user_id=$1 AND post_id=$2', [userId, postId]);
  if (existing.rows.length > 0) {
    await db.query('DELETE FROM likes WHERE user_id=$1 AND post_id=$2', [userId, postId]);
    await db.query('UPDATE posts SET like_count=MAX(like_count-1,0) WHERE id=$1', [postId]);
    return { liked: false };
  }
  await db.query('INSERT INTO likes (user_id, post_id) VALUES ($1,$2)', [userId, postId]);
  await db.query('UPDATE posts SET like_count=like_count+1 WHERE id=$1', [postId]);

  const post = await db.query('SELECT user_id FROM posts WHERE id=$1', [postId]);
  if (post.rows[0]?.user_id !== userId) {
    await db.query(
      `INSERT INTO notifications (user_id,actor_id,type,title,reference_id,reference_type)
       VALUES ($1,$2,'like','liked your post',$3,'post')`,
      [post.rows[0].user_id, userId, postId]
    );
  }
  return { liked: true };
};

// ── Save / Unsave ─────────────────────────────────────────────
const toggleSave = async (userId, postId) => {
  const existing = await db.query('SELECT id FROM saves WHERE user_id=$1 AND post_id=$2', [userId, postId]);
  if (existing.rows.length > 0) {
    await db.query('DELETE FROM saves WHERE user_id=$1 AND post_id=$2', [userId, postId]);
    await db.query('UPDATE posts SET save_count=MAX(save_count-1,0) WHERE id=$1', [postId]);
    return { saved: false };
  }
  await db.query('INSERT INTO saves (user_id, post_id) VALUES ($1,$2)', [userId, postId]);
  await db.query('UPDATE posts SET save_count=save_count+1 WHERE id=$1', [postId]);
  return { saved: true };
};

// ── Comments ──────────────────────────────────────────────────
const getComments = async (postId, page = 1, limit = 20) => {
  const offset = (page - 1) * limit;
  const { rows } = await db.query(
    `SELECT c.*, u.username, u.full_name, u.avatar_url, u.is_verified
     FROM comments c JOIN users u ON c.user_id = u.id
     WHERE c.post_id=$1 AND c.parent_id IS NULL
     ORDER BY c.created_at ASC LIMIT $2 OFFSET $3`,
    [postId, limit, offset]
  );
  return rows;
};

const addComment = async (userId, postId, { content, parent_id = null }) => {
  const { rows } = await db.query(
    `INSERT INTO comments (user_id,post_id,parent_id,content) VALUES ($1,$2,$3,$4)
     RETURNING id,content,created_at,parent_id`,
    [userId, postId, parent_id, content]
  );
  await db.query('UPDATE posts SET comment_count=comment_count+1 WHERE id=$1', [postId]);
  const post = await db.query('SELECT user_id FROM posts WHERE id=$1', [postId]);
  if (post.rows[0]?.user_id !== userId) {
    await db.query(
      `INSERT INTO notifications (user_id,actor_id,type,title,reference_id,reference_type)
       VALUES ($1,$2,'comment','commented on your post',$3,'post')`,
      [post.rows[0].user_id, userId, postId]
    );
  }
  return rows[0];
};

// ── Update Post ───────────────────────────────────────────────
const updatePost = async (userId, postId, { content }) => {
  const { rowCount } = await db.query(
    'UPDATE posts SET content=$1, updated_at=CURRENT_TIMESTAMP WHERE id=$2 AND user_id=$3',
    [content, postId, userId]
  );
  if (rowCount === 0) throw new AppError('Post not found or unauthorized', 404);
  return getPostById(postId, userId);
};

// ── Delete Post ───────────────────────────────────────────────
const deletePost = async (userId, postId) => {
  const { rowCount } = await db.query('DELETE FROM posts WHERE id=$1 AND user_id=$2', [postId, userId]);
  if (rowCount === 0) throw new AppError('Post not found or unauthorized', 404);
  await db.query('UPDATE users SET post_count=MAX(post_count-1,0) WHERE id=$1', [userId]);
  return { message: 'Post deleted' };
};

// ── User Posts ────────────────────────────────────────────────
const getUserPosts = async (userId, currentUserId, page = 1, limit = 20) => {
  const offset = (page - 1) * limit;
  const { rows } = await db.query(
    `SELECT p.*, u.username, u.full_name, u.avatar_url, u.is_verified, u.role,
       CASE WHEN l.id IS NOT NULL THEN 1 ELSE 0 END AS is_liked,
       (SELECT json_group_array(json_object(
          'id', pm.id, 
          'media_url', pm.media_url, 
          'media_type', pm.media_type, 
          'sort_order', pm.sort_order
        )) FROM post_media pm WHERE pm.post_id = p.id) AS media
     FROM posts p
     JOIN users u ON p.user_id = u.id
     LEFT JOIN likes l ON l.post_id=p.id AND l.user_id=$2
     WHERE p.user_id=$1 AND p.is_hidden=0
     ORDER BY p.created_at DESC LIMIT $3 OFFSET $4`,
    [userId, currentUserId, limit, offset]
  );
  return rows.map(r => ({ ...r, media: typeof r.media === 'string' ? JSON.parse(r.media) : (r.media || []) }));
};


module.exports = { createPost, getPostById, getFeed, getExplorePosts, toggleLike, toggleSave, getComments, addComment, updatePost, deletePost, getUserPosts };
