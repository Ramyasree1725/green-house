import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuid } from 'uuid';
import { store } from '../data/store.js';
import { authenticate, signToken } from '../middleware/auth.js';
import { ROLE_LABELS } from '../config/roles.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4).optional(),
});

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(6),
  role: z.enum([
    'super_admin',
    'municipality_admin',
    'collection_agency',
    'recycling_company',
    'field_worker',
    'citizen',
    'organization',
  ]).default('citizen'),
  zone: z.string().default('Zone A - Central'),
});

const otpRequestSchema = z.object({
  email: z.string().email(),
});

const otpVerifySchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6),
});

router.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: 'Invalid login parameters', details: parsed.error.flatten().fieldErrors });
  }
  const user = store.data.users.find((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase());
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found for email' });
  }
  const token = signToken(user);
  const permissions = store.data.platformConfig.rolePermissions[user.role] || [];
  store.addAudit(`${user.name} (${user.role})`, 'Logged in', 'auth');
  return res.json({
    success: true,
    data: { token, user, roleLabel: ROLE_LABELS[user.role], permissions },
  });
});

router.post('/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: 'Invalid registration parameters', details: parsed.error.flatten().fieldErrors });
  }
  const exists = store.data.users.some((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase());
  if (exists) {
    return res.status(409).json({ success: false, error: 'Email already registered' });
  }
  const initials = parsed.data.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const user = {
    id: `usr-${uuid().slice(0, 6)}`,
    ...parsed.data,
    greenPoints: 100,
    greenScore: 75,
    status: 'active',
    avatar: initials || 'GL',
    createdAt: new Date().toISOString(),
  };
  store.data.users.unshift(user);
  store.addAudit(`${user.name} (${user.role})`, 'Registered new account', 'auth');
  const token = signToken(user);
  const permissions = store.data.platformConfig.rolePermissions[user.role] || [];
  return res.status(201).json({
    success: true,
    data: { token, user, roleLabel: ROLE_LABELS[user.role], permissions },
  });
});

router.post('/request-otp', (req, res) => {
  const parsed = otpRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: 'Valid email is required' });
  }
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  store.data.otps[parsed.data.email.toLowerCase()] = {
    otp,
    expiresAt: Date.now() + 5 * 60 * 1000,
  };
  store.save();
  return res.json({
    success: true,
    message: 'OTP generated (returned in devResponse for local testing)',
    data: { email: parsed.data.email, devOtp: otp, expiresInSeconds: 300 },
  });
});

router.post('/verify-otp', (req, res) => {
  const parsed = otpVerifySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: 'Email and 6-digit OTP required' });
  }
  const key = parsed.data.email.toLowerCase();
  const entry = store.data.otps[key];
  if (!entry || entry.otp !== parsed.data.otp || entry.expiresAt < Date.now()) {
    return res.status(400).json({ success: false, error: 'Invalid or expired OTP' });
  }
  delete store.data.otps[key];
  const user = store.data.users.find((u) => u.email.toLowerCase() === key);
  if (!user) {
    return res.status(404).json({ success: false, error: 'No account linked to this email' });
  }
  const token = signToken(user);
  const permissions = store.data.platformConfig.rolePermissions[user.role] || [];
  store.addAudit(`${user.name} (${user.role})`, 'Verified OTP login', 'auth');
  return res.json({
    success: true,
    data: { token, user, roleLabel: ROLE_LABELS[user.role], permissions },
  });
});

router.get('/me', authenticate, (req, res) => {
  const permissions = store.data.platformConfig.rolePermissions[req.user.role] || [];
  return res.json({
    success: true,
    data: {
      user: req.user,
      roleLabel: ROLE_LABELS[req.user.role],
      permissions,
    },
  });
});

router.post('/switch-role', (req, res) => {
  const schema = z.object({ role: z.string().min(2) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: 'Role parameter required' });
  }
  const user = store.data.users.find((u) => u.role === parsed.data.role);
  if (!user) {
    return res.status(404).json({ success: false, error: `No demo account for role ${parsed.data.role}` });
  }
  const token = signToken(user);
  const permissions = store.data.platformConfig.rolePermissions[user.role] || [];
  return res.json({
    success: true,
    data: { token, user, roleLabel: ROLE_LABELS[user.role], permissions },
  });
});

export default router;
