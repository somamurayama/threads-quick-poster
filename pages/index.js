// pages/index.js
import { useEffect, useState } from "react";
import { useRouter } from "next/router";

export default function Home() {
  const [account, setAccount] = useState(null); // { connected, userId, label, expiresAt }
  const [text, setText] = useState("Hello from API");
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [log, setLog] = useState("");
  const router = useRouter();

  // アカウント状態を取得
  const fetchStatus = () =>
    fetch("/api/threads/status")
      .then((r) => r.json())
      .then(setAccount)
      .catch(() => {});

  useEffect(() => {
    fetchStatus();
  }, []);

  // OAuth 成功後のリダイレクト (?connected=1) を処理
  useEffect(() => {
    if (router.query.connected === "1") {
      fetchStatus();
      router.replace("/", undefined, { shallow: true });
    }
  }, [router.query.connected]);

  const startOAuth = () => {
    window.location.href = "/api/auth/threads/start";
  };

  const postNow = async () => {
    setLoading(true);
    setLog("投稿中…");
    try {
      const res = await fetch("/api/threads/post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text.trim(),
          imageUrl: imageUrl.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || res.statusText);
      setLog("成功: " + JSON.stringify(json, null, 2));
    } catch (e) {
      setLog("失敗: " + (e?.message || String(e)));
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await fetch("/api/auth/admin/logout", { method: "POST" });
    router.replace("/login");
  };

  // トークン有効期限の警告（7日以内）
  const tokenWarning = (() => {
    if (!account?.expiresAt) return null;
    const msLeft = new Date(account.expiresAt) - Date.now();
    const daysLeft = Math.floor(msLeft / (1000 * 60 * 60 * 24));
    if (daysLeft < 0) return "トークンの有効期限が切れています。再連携してください。";
    if (daysLeft <= 7) return `トークンの有効期限まで残り ${daysLeft} 日です。再連携を推奨します。`;
    return null;
  })();

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 16,
        padding: 24,
        fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
        background: "#f8fafc",
      }}
    >
      {/* ヘッダー */}
      <div
        style={{
          width: "min(720px, 100%)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <h1 style={{ margin: 0, fontSize: 22 }}>Threads Quick Poster</h1>
        <button
          onClick={logout}
          style={{
            padding: "6px 12px",
            borderRadius: 8,
            border: "1px solid #e5e7eb",
            background: "#fff",
            cursor: "pointer",
            fontSize: 13,
            color: "#6b7280",
          }}
        >
          ログアウト
        </button>
      </div>

      <section
        style={{
          width: "min(720px, 100%)",
          display: "grid",
          gap: 14,
          padding: 20,
          background: "#fff",
          border: "1px solid #e5e7eb",
          borderRadius: 14,
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
        }}
      >
        {/* Threads 連携 */}
        <div>
          <button
            onClick={startOAuth}
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              border: "1px solid #e5e7eb",
              cursor: "pointer",
              background: account?.connected ? "#f0fdf4" : "#f8fafc",
              fontWeight: 500,
            }}
          >
            {account?.connected
              ? `✅ 連携済み: ${account.label || account.userId}（再連携）`
              : "Threads 連携をはじめる"}
          </button>
          <p style={{ marginTop: 6, color: "#6b7280", fontSize: 13 }}>
            先に「連携」を押して認可してください（テスター承認済みが前提）。
          </p>
          {tokenWarning && (
            <p
              style={{
                marginTop: 6,
                color: "#b45309",
                fontSize: 13,
                background: "#fffbeb",
                padding: "7px 10px",
                borderRadius: 8,
              }}
            >
              ⚠️ {tokenWarning}
            </p>
          )}
        </div>

        {/* 本文 */}
        <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
          <span style={{ fontWeight: 500 }}>本文テキスト</span>
          <textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="投稿本文"
            style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb", fontSize: 14, resize: "vertical" }}
          />
        </label>

        {/* 画像URL */}
        <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
          <span style={{ fontWeight: 500 }}>画像URL（任意・公開URL）</span>
          <input
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://example.com/image.jpg（空ならテキストのみ）"
            style={{ padding: 10, borderRadius: 8, border: "1px solid #e5e7eb", fontSize: 14 }}
          />
        </label>

        {/* 投稿ボタン */}
        <button
          onClick={postNow}
          disabled={loading}
          style={{
            padding: "11px 14px",
            borderRadius: 10,
            border: "none",
            cursor: loading ? "not-allowed" : "pointer",
            background: loading ? "#e5e7eb" : "#6366f1",
            color: loading ? "#6b7280" : "#fff",
            fontWeight: 600,
            fontSize: 14,
          }}
        >
          {loading ? "投稿中…" : imageUrl ? "画像付きで投稿" : "テキスト投稿"}
        </button>

        {/* ログ出力 */}
        <pre
          style={{
            whiteSpace: "pre-wrap",
            wordBreak: "break-all",
            background: "#0a0a0a",
            color: "#e5e7eb",
            padding: 12,
            borderRadius: 10,
            fontSize: 12,
            margin: 0,
            minHeight: 48,
          }}
        >
          {log || "結果はここに表示されます"}
        </pre>
      </section>

      <p style={{ color: "#9ca3af", fontSize: 12 }}>
        ヒント: 401→未連携 / 403→権限 or テスター未承認 / 画像エラー→URL公開・形式/サイズ確認
      </p>
    </main>
  );
}
