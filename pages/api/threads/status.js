// pages/api/threads/status.js
import { tokenStore } from '../../../lib/tokenStore.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end('Method Not Allowed');
  try {
    const token = await tokenStore.get();
    if (!token) return res.status(200).json({ connected: false });
    return res.status(200).json({
      connected: true,
      userId: token.threads_user_id,
      label: token.label,
      expiresAt: token.token_expires_at || null,
    });
  } catch (e) {
    return res.status(500).json({ error: e?.message || String(e) });
  }
}
