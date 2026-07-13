const postsService = require('./posts.service');

const createPost = async (req, res, next) => {
  try {
    const media = req.uploadedFiles?.map(f => ({ url: f.url, type: f.type })) || [];
    const post_type = media.length > 0 ? (media[0].type === 'video' ? 'video' : 'image') : 'text';
    res.status(201).json(await postsService.createPost(req.user.id, { ...req.body, media, post_type }));
  } catch(e){next(e);}
};
const getFeed = async (req, res, next) => {
  try { res.json(await postsService.getFeed(req.user.id, +req.query.page||1, +req.query.limit||20)); } catch(e){next(e);}
};
const getExplore = async (req, res, next) => {
  try { res.json(await postsService.getExplorePosts(req.user.id, +req.query.page||1, +req.query.limit||20)); } catch(e){next(e);}
};
const getPost = async (req, res, next) => {
  try { res.json(await postsService.getPostById(req.params.id, req.user?.id || null)); } catch(e){next(e);}
};
const toggleLike = async (req, res, next) => {
  try { res.json(await postsService.toggleLike(req.user.id, req.params.id)); } catch(e){next(e);}
};
const toggleSave = async (req, res, next) => {
  try { res.json(await postsService.toggleSave(req.user.id, req.params.id)); } catch(e){next(e);}
};
const getComments = async (req, res, next) => {
  try { res.json(await postsService.getComments(req.params.id, +req.query.page||1)); } catch(e){next(e);}
};
const addComment = async (req, res, next) => {
  try { res.status(201).json(await postsService.addComment(req.user.id, req.params.id, req.body)); } catch(e){next(e);}
};
const deletePost = async (req, res, next) => {
  try { res.json(await postsService.deletePost(req.user.id, req.params.id)); } catch(e){next(e);}
};
const updatePost = async (req, res, next) => {
  try { res.json(await postsService.updatePost(req.user.id, req.params.id, req.body)); } catch(e){next(e);}
};
const getUserPosts = async (req, res, next) => {
  try { res.json(await postsService.getUserPosts(req.params.userId, req.user?.id || null, +req.query.page||1)); } 
  catch(e){ console.error('GET_USER_POSTS_ERROR:', e); next(e); }
};

module.exports = { createPost, getFeed, getExplore, getPost, toggleLike, toggleSave, getComments, addComment, updatePost, deletePost, getUserPosts };
