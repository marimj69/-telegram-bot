import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient();

function BotStatus() {
  return (
    <div
      dir="rtl"
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
        color: '#f1f5f9',
        padding: '2rem',
      }}
    >
      {/* Card */}
      <div
        style={{
          background: 'rgba(255,255,255,0.05)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '1.5rem',
          padding: '3rem 2.5rem',
          maxWidth: '480px',
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
        }}
      >
        {/* Icon */}
        <div
          style={{
            width: '80px',
            height: '80px',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.5rem',
            fontSize: '2.2rem',
            boxShadow: '0 8px 25px rgba(99,102,241,0.4)',
          }}
        >
          🛡️
        </div>

        {/* Title */}
        <h1
          style={{
            fontSize: '2rem',
            fontWeight: 700,
            margin: '0 0 0.5rem',
            background: 'linear-gradient(90deg, #a5b4fc, #c4b5fd)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          بوت حماية
        </h1>

        <p
          style={{
            color: '#94a3b8',
            fontSize: '1rem',
            margin: '0 0 1.5rem',
            direction: 'ltr',
          }}
        >
          @beetiqbot
        </p>

        {/* Status Badge */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'rgba(34,197,94,0.15)',
            border: '1px solid rgba(34,197,94,0.3)',
            borderRadius: '9999px',
            padding: '0.4rem 1rem',
            fontSize: '0.9rem',
            color: '#4ade80',
            marginBottom: '2rem',
          }}
        >
          <span
            style={{
              width: '8px',
              height: '8px',
              background: '#4ade80',
              borderRadius: '50%',
              animation: 'pulse 2s infinite',
              display: 'inline-block',
            }}
          />
          يعمل الآن
        </div>

        {/* Divider */}
        <div
          style={{
            height: '1px',
            background: 'rgba(255,255,255,0.08)',
            margin: '0 0 1.5rem',
          }}
        />

        {/* Features */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
            marginBottom: '2rem',
          }}
        >
          {[
            { icon: '🔒', text: 'حماية المجموعات من السبام والروابط' },
            { icon: '🤖', text: 'ردود ذكية على الكلمات المفتاحية' },
            { icon: '⏰', text: 'رسائل دورية تلقائية' },
            { icon: '⚽', text: 'تحليل مباريات كرة القدم بالذكاء الاصطناعي' },
            { icon: '👮', text: 'إدارة المشرفين وصلاحياتهم' },
          ].map((f, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                background: 'rgba(255,255,255,0.04)',
                borderRadius: '0.75rem',
                padding: '0.65rem 1rem',
                textAlign: 'right',
              }}
            >
              <span style={{ fontSize: '1.2rem' }}>{f.icon}</span>
              <span style={{ color: '#cbd5e1', fontSize: '0.9rem', flex: 1 }}>{f.text}</span>
            </div>
          ))}
        </div>

        {/* CTA */}
        <a
          href="https://t.me/beetiqbot"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'block',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            color: '#fff',
            textDecoration: 'none',
            borderRadius: '0.75rem',
            padding: '0.85rem 1.5rem',
            fontWeight: 600,
            fontSize: '1rem',
            boxShadow: '0 4px 15px rgba(99,102,241,0.4)',
            transition: 'opacity 0.2s',
          }}
          onMouseOver={e => (e.currentTarget.style.opacity = '0.85')}
          onMouseOut={e => (e.currentTarget.style.opacity = '1')}
        >
          فتح البوت في Telegram ↗
        </a>
      </div>

      {/* Footer */}
      <p
        style={{
          marginTop: '2rem',
          color: '#475569',
          fontSize: '0.8rem',
        }}
      >
        بوت حماية المجموعات © {new Date().getFullYear()}
      </p>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BotStatus />
    </QueryClientProvider>
  );
}

export default App;
