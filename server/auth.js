import crypto from 'node:crypto';
import { get, run, persist } from './db.js';

export const SESSION_COOKIE = 'tebd_sess';
export const SESSION_DAYS = 30;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(String(password), salt, 32);
  const expected = Buffer.from(hash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function createSession(userId, isAdmin = 0) {
  const token = crypto.randomBytes(24).toString('hex');
  run('INSERT INTO sessions (token, user_id, is_admin, created_at) VALUES (?, ?, ?, ?)', [
    token,
    userId || null,
    isAdmin ? 1 : 0,
    new Date().toISOString(),
  ]);
  return token;
}

export function destroySession(token) {
  if (!token) return;
  run('DELETE FROM sessions WHERE token = ?', [token]);
}

export function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (!k) continue;
    out[k] = decodeURIComponent(v);
  }
  return out;
}

export function sessionFromRequest(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const sess = get('SELECT token, user_id, is_admin, created_at FROM sessions WHERE token = ?', [token]);
  if (!sess) return null;
  return { token, userId: sess.user_id ? Number(sess.user_id) : null, isAdmin: Number(sess.is_admin) === 1 };
}

export function setSessionCookie(res, token) {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`
  );
}

export function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

export function safeCompare(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function cleanupSessions() {
  const cutoff = new Date(Date.now() - SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  run('DELETE FROM sessions WHERE created_at < ?', [cutoff]);
  persist();
}
