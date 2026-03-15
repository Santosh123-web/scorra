const authService = require('./auth.service');

const register = async (req, res, next) => {
  try { res.status(201).json(await authService.register(req.body)); } catch(e){next(e);}
};
const login = async (req, res, next) => {
  try { res.json(await authService.login(req.body)); } catch(e){next(e);}
};
const verifyOtp = async (req, res, next) => {
  try { res.json(await authService.verifyOtp(req.body)); } catch(e){next(e);}
};
const resendOtp = async (req, res, next) => {
  try { res.json(await authService.resendOtp(req.body.email)); } catch(e){next(e);}
};
const forgotPassword = async (req, res, next) => {
  try { res.json(await authService.forgotPassword(req.body.email)); } catch(e){next(e);}
};
const resetPassword = async (req, res, next) => {
  try { res.json(await authService.resetPassword(req.body)); } catch(e){next(e);}
};
const changePassword = async (req, res, next) => {
  try { res.json(await authService.changePassword(req.user.id, req.body)); } catch(e){next(e);}
};
const googleAuth = async (req, res, next) => {
  try { res.json(await authService.googleAuth(req.body)); } catch(e){next(e);}
};
const refresh = async (req, res, next) => {
  try { res.json(await authService.refresh(req.body)); } catch(e){next(e);}
};
const logout = async (req, res, next) => {
  try { res.json(await authService.logout(req.user.id, req.body.refreshToken)); } catch(e){next(e);}
};
const me = (req, res) => res.json({ user: req.user });

module.exports = { register, login, verifyOtp, resendOtp, forgotPassword, resetPassword, changePassword, googleAuth, refresh, logout, me };
