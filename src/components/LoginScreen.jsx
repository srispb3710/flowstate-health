import { useAuth } from '../contexts/AuthContext';

const T = { bg: "#f6f5f1", text: "#1a1a1a", textLt: "#8a8a8a", textXlt: "#b5b5b5", accent: "#16a34a" };

export default function LoginScreen() {
  const { login } = useAuth();
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: T.bg, fontFamily: "'DM Sans', sans-serif", padding: 20 }}>
      <div style={{ textAlign: 'center', maxWidth: 400 }}>
        <div style={{ fontSize: 56, marginBottom: 16 }}>🌿</div>
        <h1 style={{ fontSize: 32, fontWeight: 800, color: T.text, marginBottom: 4, fontFamily: "'Newsreader', Georgia, serif" }}>FlowState Health</h1>
        <p style={{ fontSize: 15, color: T.textLt, marginBottom: 32, lineHeight: 1.6 }}>
          Family health tracking, together.<br />Meals, movement, metrics — one shared space.
        </p>
        <button onClick={login} style={{
          padding: '14px 32px', borderRadius: 12, border: 'none', cursor: 'pointer',
          background: T.accent, color: '#fff', fontSize: 15, fontWeight: 700,
          boxShadow: `0 4px 20px ${T.accent}40`, display: 'inline-flex', alignItems: 'center', gap: 10,
        }}>
          <svg width="18" height="18" viewBox="0 0 48 48">
            <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.9 33.1 29.4 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C33.9 5.7 29.2 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.2-2.7-.4-3.9z"/>
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.3 15.7 18.8 13 24 13c3 0 5.8 1.1 7.9 3l5.7-5.7C33.9 5.7 29.2 4 24 4c-7.7 0-14.3 4.4-17.7 10.7z"/>
            <path fill="#4CAF50" d="M24 44c5 0 9.5-1.6 13.2-4.4l-6.1-5.2C29.1 35.8 26.7 36.7 24 36.7c-5.3 0-9.8-3.6-11.3-8.5l-6.5 5C9.5 39.4 16.2 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4 5.4l6.1 5.2C36.8 39.2 44 34 44 24c0-1.3-.2-2.7-.4-3.9z"/>
          </svg>
          Sign in with Google
        </button>
        <p style={{ fontSize: 12, color: T.textXlt, marginTop: 24, lineHeight: 1.5 }}>
          One login for the whole family.<br />Perfect for the kitchen fridge screen.
        </p>
      </div>
    </div>
  );
}
