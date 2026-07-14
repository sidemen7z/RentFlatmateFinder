import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="page" style={{ paddingTop: '60px' }}>
      {/* Hero Section */}
      <section style={{ textAlign: 'center', marginBottom: '80px' }}>
        <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🏠</div>
        <h1 style={{
          fontFamily: 'var(--font-heading)',
          fontSize: 'clamp(2rem, 5vw, 3.5rem)',
          fontWeight: 800,
          lineHeight: 1.1,
          marginBottom: '20px',
        }}>
          <span style={{
            background: 'var(--gradient-primary)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            AI-Powered
          </span>
          <br />
          Room & Flatmate Matching
        </h1>
        <p style={{
          fontSize: '1.15rem',
          color: 'var(--text-secondary)',
          maxWidth: '600px',
          margin: '0 auto 36px',
          lineHeight: 1.7,
        }}>
          Finding the right room isn't just about price — it's about compatibility.
          Our AI engine matches tenants with rooms based on budget, location, and lifestyle preferences.
        </p>
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/register" className="btn btn-primary btn-lg">
            🚀 Get Started Free
          </Link>
          <Link to="/login" className="btn btn-outline btn-lg">
            Sign In
          </Link>
        </div>
      </section>

      {/* Features */}
      <section style={{ marginBottom: '80px' }}>
        <h2 style={{
          textAlign: 'center',
          fontSize: '1.8rem',
          marginBottom: '48px',
          fontFamily: 'var(--font-heading)',
        }}>
          How It Works
        </h2>
        <div className="grid-cards" style={{ maxWidth: '1000px', margin: '0 auto' }}>
          {[
            {
              icon: '📝',
              title: 'List or Search',
              desc: 'Owners post rooms with details. Tenants create profiles with preferences and budget range.',
            },
            {
              icon: '🤖',
              title: 'AI Compatibility Scoring',
              desc: 'Our AI analyzes each tenant–listing pair and computes a compatibility score from 0 to 100.',
            },
            {
              icon: '💬',
              title: 'Connect & Chat',
              desc: 'Express interest, get matched, and chat in real-time once the owner accepts.',
            },
          ].map((feature, i) => (
            <div key={i} className="glass-card" style={{
              padding: '36px 28px',
              textAlign: 'center',
              animationDelay: `${i * 0.1}s`,
            }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '16px' }}>{feature.icon}</div>
              <h3 style={{
                fontSize: '1.2rem',
                marginBottom: '12px',
                fontFamily: 'var(--font-heading)',
              }}>{feature.title}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6 }}>
                {feature.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Role Section */}
      <section style={{ marginBottom: '80px' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '24px',
          maxWidth: '800px',
          margin: '0 auto',
        }}>
          <div className="glass-card" style={{ padding: '36px 28px' }}>
            <h3 style={{
              fontSize: '1.3rem',
              marginBottom: '16px',
              fontFamily: 'var(--font-heading)',
              color: 'var(--accent-indigo)',
            }}>
              🏡 For Owners
            </h3>
            <ul style={{
              color: 'var(--text-secondary)',
              listStyle: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              fontSize: '0.95rem',
            }}>
              <li>✓ Post rooms with photos and details</li>
              <li>✓ Get notified when high-match tenants are interested</li>
              <li>✓ Accept or decline interest requests</li>
              <li>✓ Chat in real-time with matched tenants</li>
              <li>✓ Mark listings as filled when occupied</li>
            </ul>
          </div>
          <div className="glass-card" style={{ padding: '36px 28px' }}>
            <h3 style={{
              fontSize: '1.3rem',
              marginBottom: '16px',
              fontFamily: 'var(--font-heading)',
              color: 'var(--accent-violet)',
            }}>
              🔍 For Tenants
            </h3>
            <ul style={{
              color: 'var(--text-secondary)',
              listStyle: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              fontSize: '0.95rem',
            }}>
              <li>✓ Set budget range and preferred location</li>
              <li>✓ Browse listings ranked by AI compatibility</li>
              <li>✓ See score explanations for every match</li>
              <li>✓ Express interest with one click</li>
              <li>✓ Get email notifications on acceptance</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        textAlign: 'center',
        padding: '32px 0',
        borderTop: '1px solid var(--border-color)',
        color: 'var(--text-muted)',
        fontSize: '0.85rem',
      }}>
        <p>© 2026 Rent & Flatmate Finder. Built with ❤️ and AI.</p>
      </footer>
    </div>
  );
}
