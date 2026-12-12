import * as authService from '../services/auth.service.js';

export async function register(req, res) {
  const session = await authService.register(req.body);
  res.status(201).json(session);
}

export async function login(req, res) {
  const session = await authService.login(req.body);
  res.json(session);
}

export async function refresh(req, res) {
  const session = await authService.refresh(req.body.refreshToken);
  res.json(session);
}

export async function me(req, res) {
  res.json({ user: authService.getProfile(req.user) });
}

export async function updateProfile(req, res) {
  const user = await authService.updateProfile(req.user, req.body);
  res.json({ user });
}

export async function changePassword(req, res) {
  const session = await authService.changePassword(req.user, req.body);
  res.json(session);
}

export async function deleteAccount(req, res) {
  const result = await authService.deleteAccount(req.user, req.body);
  res.json(result);
}
