const usersService = require('./users.service');
const { uploadSingle } = require('../../middleware/upload.middleware');

const getProfile = async (req, res, next) => {
  try { res.json(await usersService.getProfile(req.params.username, req.user?.id)); } catch(e){next(e);}
};
const updateProfile = async (req, res, next) => {
  try {
    const avatarFile = req.uploadedFiles?.[0];
    const data = { ...req.body };
    if (avatarFile) data.avatar_url = avatarFile.url;
    res.json(await usersService.updateProfile(req.user.id, req.user.role, data));
  } catch(e){next(e);}
};
const followUser = async (req, res, next) => {
  try { res.json(await usersService.followUser(req.user.id, req.params.id)); } catch(e){next(e);}
};
const unfollowUser = async (req, res, next) => {
  try { res.json(await usersService.unfollowUser(req.user.id, req.params.id)); } catch(e){next(e);}
};
const getFollowers = async (req, res, next) => {
  try { res.json(await usersService.getFollowers(req.params.id, +req.query.page||1)); } catch(e){next(e);}
};
const getFollowing = async (req, res, next) => {
  try { res.json(await usersService.getFollowing(req.params.id, +req.query.page||1)); } catch(e){next(e);}
};
const searchUsers = async (req, res, next) => {
  try { res.json(await usersService.searchUsers(req.query.q, req.query.role, +req.query.page||1)); } catch(e){next(e);}
};
const getSuggestions = async (req, res, next) => {
  try { res.json(await usersService.getSuggestions(req.user.id)); } catch(e){next(e);}
};
const completeOnboarding = async (req, res, next) => {
  try { res.json(await usersService.completeOnboarding(req.user.id, req.user.role, req.body)); } catch(e){next(e);}
};
const deleteAccount = async (req, res, next) => {
  try {
    await require('../../config/database').query('DELETE FROM users WHERE id=$1', [req.user.id]);
    res.json({ message: 'Account deleted successfully' });
  } catch(e){next(e);}
};
const getSettings = async (req, res, next) => {
  try { res.json(await usersService.getSettings(req.user.id)); } catch(e){next(e);}
};
const updateSettings = async (req, res, next) => {
  try { res.json(await usersService.updateSettings(req.user.id, req.body)); } catch(e){next(e);}
};
const changeEmail = async (req, res, next) => {
  try { res.json(await usersService.changeEmail(req.user.id, req.body.newEmail)); } catch(e){next(e);}
};

module.exports = {
  getProfile, updateProfile, followUser, unfollowUser, getFollowers, getFollowing,
  searchUsers, getSuggestions, completeOnboarding, deleteAccount, getSettings, updateSettings, changeEmail
};
