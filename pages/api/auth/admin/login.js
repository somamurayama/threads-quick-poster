// pages/api/auth/admin/login.js
import { createHmac } from 'crypto';

export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end('Method Not Allowed');

  const { ADMIN_PASSWORD } = process.env;
  if (!ADMIN_PASSWORD) {
    return res.status(503).json({ error: '環境変数 ADMIN_PASSWORD が設定されていません' });
  }

  const { password } = req.body || {};
  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'パスワードが違います' });
  }

  // 7日間有効なHMACセッションクッキーを発行
  const expiry = String(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const sig = createHmac('sha256', ADMIN_PASSWORD).update(expiry).digest('hex');

  res.setHeader(
    'Set-Cookie',
    `admin_session=${expiry}:${sig}; HttpOnly; Path=/; Max-Age=${7 * 24 * 3600}; SameSite=Lax`
  );
  return res.status(200).json({ ok: true });
}
