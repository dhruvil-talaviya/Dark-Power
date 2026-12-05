import { Request } from 'express';
import { AdminAuditLog } from '../models';

export async function recordAdminAudit(
  req: Request,
  action: string,
  resourceType: string,
  resourceId?: string,
  changes?: Record<string, unknown>
): Promise<void> {
  if (!req.currentAdmin) return;
  try {
    await AdminAuditLog.create({
      admin: req.currentAdmin.id,
      adminEmail: req.currentAdmin.email,
      action,
      resourceType,
      resourceId,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.get('user-agent'),
      changes,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to write audit log', err);
  }
}
