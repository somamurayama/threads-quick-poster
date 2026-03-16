// pages/login.js
import { useState } from 'react';
import { useRouter } from 'next/router';

export default function Login() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const j = await res.json();
        setError(j?.error || 'ログインに失敗しました');
        return;
      }
      router.replace('/');
    } catch (e) {
      setError(e?.message || 'エラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  const noPassword = router.query.error === 'no_password';

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        background: '#f8fafc',
      }}
    >
      <form
        onSubmit={submit}
        style={{
          display: 'grid',
          gap: 14,
          width: 320,
          padding: 28,
          background: '#fff',
          border: '1px solid #e5e7eb',
          borderRadius: 14,
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
        }}
      >
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Threads Quick Poster</h1>

        {noPassword && (
          <p style={{ color: '#ef4444', margin: 0, fontSize: 13, background: '#fef2f2', padding: '8px 10px', borderRadius: 8 }}>
            環境変数 <code>ADMIN_PASSWORD</code> を設定してください。
          </p>
        )}

        <label style={{ display: 'grid', gap: 6, fontSize: 14 }}>
          <span style={{ fontWeight: 500 }}>管理パスワード</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="ADMIN_PASSWORD の値"
            required
            autoFocus
            style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 14 }}
          />
        </label>

        {error && (
          <p style={{ color: '#ef4444', margin: 0, fontSize: 13 }}>{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '10px 14px',
            borderRadius: 10,
            border: 'none',
            background: loading ? '#a5b4fc' : '#6366f1',
            color: '#fff',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: 14,
          }}
        >
          {loading ? 'ログイン中…' : 'ログイン'}
        </button>
      </form>
    </main>
  );
}
