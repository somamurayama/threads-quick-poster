// pages/api/auth/threads/start.js
import { randomBytes } from 'crypto';

export default function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end('Method Not Allowed');

  const { THREADS_APP_ID, THREADS_REDIRECT_URL } = process.env;
  if (!THREADS_APP_ID || !THREADS_REDIRECT_URL) {
    return res.status(500).json({ error: '環境変数 THREADS_APP_ID / THREADS_REDIRECT_URL を設定してください。' });
  }

  const scope = [
    'threads_basic',
    'threads_content_publish',
    'threads_manage_insights',
  ].join(',');

  // CSRF対策: state パラメータを生成してクッキーに保存
  const state = randomBytes(16).toString('hex');

  const authUrl = new URL('https://www.threads.net/oauth/authorize');
  authUrl.searchParams.set('client_id', THREADS_APP_ID);
  authUrl.searchParams.set('redirect_uri', THREADS_REDIRECT_URL);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', scope);
  authUrl.searchParams.set('state', state);

  // state を一時クッキーに保存（10分間有効）
  res.setHeader(
    'Set-Cookie',
    `oauth_state=${state}; HttpOnly; Path=/; Max-Age=600; SameSite=Lax`
  );

  // デバッグ表示: /api/auth/threads/start?debug=1 でURL文字列を返す
  if (req.query.debug === '1') {
    return res.status(200).send(authUrl.toString());
  }

  return res.redirect(authUrl.toString());
}
