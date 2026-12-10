import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { Admin, User } from '../models';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/helpers';
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens';
import { env } from '../config/env';
import { invalidateAuthCache } from '../middleware/auth';
import { notificationService } from '../services/notificationService';
import { recordAdminAudit } from '../services/auditService';

const googleClient = env.google.clientId ? new OAuth2Client(env.google.clientId) : null;
const ADMIN_SESSION_DURATION_MS = 30 * 60 * 1000;

function setAuthCookies(
  res: Response,
  prefix: 'mt_customer' | 'mt_admin',
  accessToken: string,
  refreshToken: string
) {
  const cookieOpts = {
    httpOnly: true,
    sameSite: env.cookie.secure ? ('none' as const) : ('lax' as const),
    secure: env.cookie.secure,
    path: '/',
  };
  res.cookie(`${prefix}_access`, accessToken, { ...cookieOpts, maxAge: 15 * 60 * 1000 });
  res.cookie(`${prefix}_refresh`, refreshToken, {
    ...cookieOpts,
    maxAge: prefix === 'mt_admin' ? ADMIN_SESSION_DURATION_MS : 30 * 24 * 60 * 60 * 1000,
  });
}

function clearAuthCookies(res: Response, prefix: 'mt_customer' | 'mt_admin') {
  const clearOpts = {
    httpOnly: true,
    sameSite: env.cookie.secure ? ('none' as const) : ('lax' as const),
    secure: env.cookie.secure,
    path: '/',
  };
  res.clearCookie(`${prefix}_access`, clearOpts);
  res.clearCookie(`${prefix}_refresh`, clearOpts);
}

export const registerCustomer = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, phone, password } = req.body as {
    name: string;
    email: string;
    phone?: string;
    password: string;
  };

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    phone,
    passwordHash,
    lastLoginAt: new Date(),
  });

  const payload = { sub: String(user._id), email: user.email, type: 'customer' as const };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  user.refreshTokenHashes = [hashToken(refreshToken)];
  await user.save();

  setAuthCookies(res, 'mt_customer', accessToken, refreshToken);

  await notificationService.notify({
    audience: 'customer',
    userId: String(user._id),
    eventType: 'registration_confirmation',
    title: 'Welcome to Dark Power',
    message: `Dear ${user.name}, welcome to Dark Power. Enjoy refined Belgian-crafted dates chocolates delivered across India.`,
    recipientEmail: user.email,
    recipientPhone: user.phone,
  });

  res.status(201).json({
    success: true,
    data: {
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
      },
    },
  });
});

export const loginCustomer = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as { email: string; password: string };
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    '+passwordHash +refreshTokenHashes'
  );

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }
  if (user.isBlocked) {
    throw new AppError('Your account has been suspended. Please contact concierge.', 403, 'ACCOUNT_BLOCKED');
  }

  const payload = { sub: String(user._id), email: user.email, type: 'customer' as const };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  user.refreshTokenHashes = [...user.refreshTokenHashes.slice(-4), hashToken(refreshToken)];
  user.lastLoginAt = new Date();
  await user.save();

  setAuthCookies(res, 'mt_customer', accessToken, refreshToken);

  res.json({
    success: true,
    data: {
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
      },
    },
  });
});

export const googleLoginCustomer = asyncHandler(async (req: Request, res: Response) => {
  const { credential } = req.body as { credential: string };

  let googleId = '';
  let email = '';
  let name = '';
  let avatar = '';

  if (googleClient && env.google.clientId && !env.google.clientId.includes('your_google')) {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.google.clientId,
    });
    const gp = ticket.getPayload();
    if (!gp?.email) {
      throw new AppError('Unable to verify Google account email.', 401, 'GOOGLE_AUTH_FAILED');
    }
    googleId = gp.sub;
    email = gp.email.toLowerCase();
    name = gp.name || email.split('@')[0];
    avatar = gp.picture || '';
  } else {
    throw new AppError(
      'Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID to enable Google login.',
      503,
      'GOOGLE_OAUTH_UNCONFIGURED'
    );
  }

  let user = await User.findOne({ $or: [{ googleId }, { email }] }).select('+refreshTokenHashes');
  if (!user) {
    user = await User.create({
      name,
      email,
      googleId,
      avatar,
      isEmailVerified: true,
      lastLoginAt: new Date(),
    });
  } else {
    if (user.isBlocked) {
      throw new AppError('Your account has been suspended.', 403, 'ACCOUNT_BLOCKED');
    }
    if (!user.googleId) user.googleId = googleId;
    if (!user.avatar && avatar) user.avatar = avatar;
    user.isEmailVerified = true;
    user.lastLoginAt = new Date();
  }

  const payload = { sub: String(user._id), email: user.email, type: 'customer' as const };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  user.refreshTokenHashes = [...(user.refreshTokenHashes || []).slice(-4), hashToken(refreshToken)];
  await user.save();

  setAuthCookies(res, 'mt_customer', accessToken, refreshToken);

  res.json({
    success: true,
    data: {
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
      },
    },
  });
});

export const refreshCustomerToken = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies?.mt_customer_refresh;
  if (!token) throw new AppError('Refresh token missing.', 401, 'UNAUTHORIZED');

  const payload = verifyRefreshToken(token);
  if (payload.type !== 'customer') throw new AppError('Invalid token type.', 403, 'FORBIDDEN');

  const user = await User.findById(payload.sub).select('+refreshTokenHashes');
  if (!user || user.isBlocked) throw new AppError('Account unavailable.', 401, 'UNAUTHORIZED');

  const incomingHash = hashToken(token);
  if (!user.refreshTokenHashes.includes(incomingHash)) {
    throw new AppError('Refresh token revoked.', 401, 'TOKEN_REVOKED');
  }

  const nextPayload = { sub: String(user._id), email: user.email, type: 'customer' as const };
  const accessToken = signAccessToken(nextPayload);
  const newRefreshToken = signRefreshToken(nextPayload);

  user.refreshTokenHashes = [
    ...user.refreshTokenHashes.filter((h) => h !== incomingHash).slice(-4),
    hashToken(newRefreshToken),
  ];
  await user.save();

  setAuthCookies(res, 'mt_customer', accessToken, newRefreshToken);

  res.json({
    success: true,
    data: {
      accessToken,
      user: { id: user._id, name: user.name, email: user.email, phone: user.phone },
    },
  });
});

export const logoutCustomer = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies?.mt_customer_refresh;
  if (token) {
    try {
      const payload = verifyRefreshToken(token);
      await User.findByIdAndUpdate(payload.sub, {
        $pull: { refreshTokenHashes: hashToken(token) },
      });
      invalidateAuthCache(payload.sub);
    } catch {
      // ignore invalid token during logout
    }
  }
  clearAuthCookies(res, 'mt_customer');
  res.json({ success: true, message: 'Logged out successfully.' });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body as { email: string };
  const user = await User.findOne({ email: email?.toLowerCase() });
  if (user) {
    const rawToken = crypto.randomBytes(24).toString('hex');
    user.resetPasswordToken = hashToken(rawToken);
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    const resetLink = `${env.appUrl}/account/reset-password?token=${rawToken}`;
    await notificationService.sendEmail(
      user.email,
      'Dark Power — Password Reset Request',
      `Use the link below within 30 minutes to reset your password: ${resetLink}`
    );
  }
  res.json({
    success: true,
    message: 'If an account matches that email, a password reset link has been dispatched.',
  });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { token, password } = req.body as { token: string; password: string };
  if (!token || !password || password.length < 8) {
    throw new AppError('Valid reset token and password (min 8 chars) required.', 400, 'INVALID_INPUT');
  }
  const user = await User.findOne({
    resetPasswordToken: hashToken(token),
    resetPasswordExpires: { $gt: new Date() },
  }).select('+passwordHash +refreshTokenHashes');

  if (!user) {
    throw new AppError('Password reset token is invalid or expired.', 400, 'INVALID_TOKEN');
  }

  user.passwordHash = await bcrypt.hash(password, 10);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  user.refreshTokenHashes = [];
  await user.save();
  invalidateAuthCache(String(user._id));

  res.json({ success: true, message: 'Your password has been updated. Please sign in.' });
});

export const getCustomerProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.currentUser!.id).lean();
  if (!user) throw new AppError('Customer not found', 404, 'NOT_FOUND');
  res.json({ success: true, data: user });
});

export const updateCustomerProfile = asyncHandler(async (req: Request, res: Response) => {
  const { name, phone } = req.body as { name?: string; phone?: string };
  const user = await User.findByIdAndUpdate(
    req.currentUser!.id,
    { ...(name ? { name } : {}), ...(phone !== undefined ? { phone } : {}) },
    { new: true }
  ).lean();
  res.json({ success: true, data: user });
});

// ======================== ADMIN AUTHENTICATION ========================

export const loginAdmin = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as { email: string; password: string };
  const admin = await Admin.findOne({ email: email.toLowerCase() }).select(
    '+passwordHash +refreshTokenHashes'
  );

  if (!admin || !admin.isActive || !(await admin.comparePassword(password))) {
    throw new AppError('Invalid administrator credentials.', 401, 'INVALID_ADMIN_CREDENTIALS');
  }

  const payload = {
    sub: String(admin._id),
    email: admin.email,
    type: 'admin' as const,
    role: admin.role,
    permissions: admin.permissions,
    sessionExpiresAt: Date.now() + ADMIN_SESSION_DURATION_MS,
  };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  admin.refreshTokenHashes = [...admin.refreshTokenHashes.slice(-4), hashToken(refreshToken)];
  admin.lastLoginAt = new Date();
  await admin.save();

  setAuthCookies(res, 'mt_admin', accessToken, refreshToken);
  req.currentAdmin = {
    id: String(admin._id),
    email: admin.email,
    name: admin.name,
    role: admin.role,
    permissions: admin.permissions,
  };
  await recordAdminAudit(req, 'ADMIN_LOGIN', 'Admin', String(admin._id));

  res.json({
    success: true,
    data: {
      accessToken,
      sessionExpiresAt: payload.sessionExpiresAt,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions,
      },
    },
  });
});

export const refreshAdminToken = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies?.mt_admin_refresh;
  if (!token) throw new AppError('Admin refresh token missing.', 401, 'ADMIN_UNAUTHORIZED');

  const payload = verifyRefreshToken(token);
  if (payload.type !== 'admin') throw new AppError('Invalid token type.', 403, 'FORBIDDEN');
  if (!payload.sessionExpiresAt || payload.sessionExpiresAt <= Date.now()) {
    clearAuthCookies(res, 'mt_admin');
    throw new AppError('Admin session expired. Please sign in again.', 401, 'ADMIN_SESSION_EXPIRED');
  }

  const admin = await Admin.findById(payload.sub).select('+refreshTokenHashes');
  if (!admin || !admin.isActive) throw new AppError('Admin unavailable.', 401, 'ADMIN_UNAUTHORIZED');

  const incomingHash = hashToken(token);
  if (!admin.refreshTokenHashes.includes(incomingHash)) {
    throw new AppError('Admin refresh token revoked.', 401, 'TOKEN_REVOKED');
  }

  const nextPayload = {
    sub: String(admin._id),
    email: admin.email,
    type: 'admin' as const,
    role: admin.role,
    permissions: admin.permissions,
    sessionExpiresAt: payload.sessionExpiresAt,
  };
  const accessToken = signAccessToken(nextPayload);
  const newRefreshToken = signRefreshToken(nextPayload);

  admin.refreshTokenHashes = [
    ...admin.refreshTokenHashes.filter((h) => h !== incomingHash).slice(-4),
    hashToken(newRefreshToken),
  ];
  await admin.save();

  setAuthCookies(res, 'mt_admin', accessToken, newRefreshToken);

  res.json({
    success: true,
    data: {
      accessToken,
      sessionExpiresAt: payload.sessionExpiresAt,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions,
      },
    },
  });
});

export const logoutAdmin = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies?.mt_admin_refresh;
  if (token) {
    try {
      const payload = verifyRefreshToken(token);
      await Admin.findByIdAndUpdate(payload.sub, {
        $pull: { refreshTokenHashes: hashToken(token) },
      });
      invalidateAuthCache(payload.sub);
    } catch {
      // ignore
    }
  }
  clearAuthCookies(res, 'mt_admin');
  res.json({ success: true, message: 'Admin logged out.' });
});

export const getAdminProfile = asyncHandler(async (req: Request, res: Response) => {
  const admin = await Admin.findById(req.currentAdmin!.id).lean();
  res.json({ success: true, data: admin });
});
