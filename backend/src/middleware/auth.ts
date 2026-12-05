import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, TokenPayload } from '../utils/tokens';
import { AppError } from '../utils/AppError';
import { User, Admin } from '../models';

declare global {
  namespace Express {
    interface Request {
      auth?: TokenPayload;
      currentUser?: { id: string; email: string; name: string };
      currentAdmin?: { id: string; email: string; name: string; role: string; permissions: string[] };
    }
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export const optionalCustomerAuth = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = extractBearerToken(req) || req.cookies?.mt_customer_access;
    if (!token) return next();
    const payload = verifyAccessToken(token);
    if (payload.type === 'customer') {
      const user = await User.findById(payload.sub).select('name email isBlocked').lean();
      if (user && !user.isBlocked) {
        req.auth = payload;
        req.currentUser = { id: String(user._id), email: user.email, name: user.name };
      }
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
};

export const requireCustomerAuth = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = extractBearerToken(req) || req.cookies?.mt_customer_access;
    if (!token) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    const payload = verifyAccessToken(token);
    if (payload.type !== 'customer') {
      return next(new AppError('Customer session required', 403, 'FORBIDDEN'));
    }
    const user = await User.findById(payload.sub).select('name email isBlocked').lean();
    if (!user) {
      return next(new AppError('Account not found', 401, 'UNAUTHORIZED'));
    }
    if (user.isBlocked) {
      return next(new AppError('Your account has been suspended. Please contact concierge.', 403, 'ACCOUNT_BLOCKED'));
    }
    req.auth = payload;
    req.currentUser = { id: String(user._id), email: user.email, name: user.name };
    next();
  } catch {
    next(new AppError('Invalid or expired session token', 401, 'TOKEN_EXPIRED'));
  }
};

export const requireAdminAuth = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = extractBearerToken(req) || req.cookies?.mt_admin_access;
    if (!token) {
      return next(new AppError('Admin authentication required', 401, 'ADMIN_UNAUTHORIZED'));
    }
    const payload = verifyAccessToken(token);
    if (payload.type !== 'admin') {
      return next(new AppError('Admin privileges required', 403, 'FORBIDDEN'));
    }
    if (!payload.sessionExpiresAt || payload.sessionExpiresAt <= Date.now()) {
      return next(new AppError('Admin session expired. Please sign in again.', 401, 'ADMIN_SESSION_EXPIRED'));
    }
    const admin = await Admin.findById(payload.sub).select('name email role permissions isActive').lean();
    if (!admin || !admin.isActive) {
      return next(new AppError('Admin account inactive or not found', 401, 'ADMIN_UNAUTHORIZED'));
    }
    req.auth = payload;
    req.currentAdmin = {
      id: String(admin._id),
      email: admin.email,
      name: admin.name,
      role: admin.role,
      permissions: admin.permissions,
    };
    next();
  } catch {
    next(new AppError('Invalid or expired admin session', 401, 'ADMIN_TOKEN_EXPIRED'));
  }
};

export const requireAdminPermission = (permission: string) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.currentAdmin) {
      return next(new AppError('Admin authentication required', 401, 'ADMIN_UNAUTHORIZED'));
    }
    const { role, permissions } = req.currentAdmin;
    if (role === 'super_admin' || permissions.includes('*') || permissions.includes(permission)) {
      return next();
    }
    return next(new AppError(`Missing required permission: ${permission}`, 403, 'FORBIDDEN'));
  };
};
