import AuditLog from '../models/AuditLog.js';

const SENSITIVE_KEYS = new Set(['password', 'currentPassword', 'newPassword', 'token', 'secret']);

function sanitizeDetails(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeDetails);
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    clean[k] = SENSITIVE_KEYS.has(k) ? '[REDACTED]' : sanitizeDetails(v);
  }
  return clean;
}

export async function recordAuditLog({
  req,
  actorId,
  actorRole,
  action,
  resourceType,
  resourceId = '',
  status = 'SUCCESS',
  details = {},
}) {
  try {
    await AuditLog.create({
      actor: actorId || req?.user?._id || undefined,
      actorRole: actorRole || req?.user?.role || 'anonymous',
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : '',
      status,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
      userAgent: req?.get?.('user-agent') || '',
      details: sanitizeDetails(details),
    });
  } catch (err) {
    // Audit logging should never interrupt clinical operations
    console.error('AuditLog write skipped:', err.message);
  }
}
