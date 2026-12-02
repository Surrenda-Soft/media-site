import { useEffect, useState, type CSSProperties } from 'react';
import { useRouter } from '../router';
import { BrandLogo } from './BrandLogo';
import { CloseIcon, MenuIcon, SparklesIcon } from './Icons';

const NAV_ITEMS = [
  { label: 'Home', path: '/' },
  { label: 'Media', path: '/media' },
  { label: 'Resources', path: '/resources' },
  { label: 'Contact', path: '/contact' },
] as const;

export function Header() {
  const { route, navigate } = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleNav = (to: string) => {
    setMobileOpen(false);
    navigate(to);
  };

  return (
    <header style={styles.headerWrap}>
      {/* Global Announcement Bar */}
      <div style={styles.announcementBar}>
        <div className="container" style={styles.announcementInner}>
          <span>14 December — A National Day of Remembrance, Goodness and Unity.</span>
        </div>
      </div>

      {/* Main Navigation */}
      <div style={styles.navBar}>
        <div className="container" style={styles.navInner}>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/');
            }}
            aria-label="Good Deed Day — Go to homepage"
            style={styles.logoLink}
          >
            <BrandLogo variant="horizontal" height={46} />
          </a>

          {/* Desktop Navigation */}
          <nav aria-label="Main navigation" style={styles.desktopNav} className="desktop-nav">
            {NAV_ITEMS.map((item) => {
              const active = route === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.path);
                  }}
                  aria-current={active ? 'page' : undefined}
                  style={{
                    ...styles.navLink,
                    ...(active ? styles.navLinkActive : {}),
                  }}
                >
                  {item.label}
                </a>
              );
            })}
            <a
              href="/light-up-australia"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/light-up-australia');
              }}
              className="btn btn-primary btn-sm"
              style={styles.ctaButton}
            >
              <SparklesIcon size={16} />
              Light Up Australia
            </a>
          </nav>

          {/* Mobile Action + Menu Button */}
          <div style={styles.mobileControls} className="mobile-controls">
            <a
              href="/light-up-australia"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/light-up-australia');
              }}
              className="btn btn-primary btn-sm"
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
            >
              Light Up
            </a>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              style={styles.menuBtn}
            >
              {mobileOpen ? <CloseIcon size={24} /> : <MenuIcon size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <nav id="mobile-nav-drawer" aria-label="Mobile navigation" style={styles.mobileDrawer} className="mobile-drawer">
            <div className="container" style={styles.mobileDrawerInner}>
              {NAV_ITEMS.map((item) => {
                const active = route === item.path;
                return (
                  <a
                    key={item.path}
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav(item.path);
                    }}
                    aria-current={active ? 'page' : undefined}
                    style={{
                      ...styles.mobileLink,
                      ...(active ? styles.mobileLinkActive : {}),
                    }}
                  >
                    {item.label}
                  </a>
                );
              })}
              <a
                href="/light-up-australia"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/light-up-australia');
                }}
                className="btn btn-primary"
                style={{ width: '100%', marginTop: '0.5rem' }}
              >
                <SparklesIcon size={18} />
                Light Up Australia
              </a>
            </div>
          </nav>
        )}
      </div>

      <style>{`
        .desktop-nav { display: none !important; }
        .mobile-controls { display: flex !important; }
        @media (min-width: 860px) {
          .desktop-nav { display: flex !important; }
          .mobile-controls { display: none !important; }
          .mobile-drawer { display: none !important; }
        }
      `}</style>
    </header>
  );
}

const styles: Record<string, CSSProperties> = {
  headerWrap: {
    position: 'sticky',
    top: 0,
    zIndex: 100,
    backgroundColor: 'var(--pure-white)',
    boxShadow: '0 2px 12px rgba(7, 62, 72, 0.06)',
  },
  announcementBar: {
    backgroundColor: 'var(--deep-teal)',
    color: 'var(--pure-white)',
    fontSize: '0.875rem',
    fontWeight: 500,
    padding: '0.5rem 0',
    textAlign: 'center',
  },
  announcementInner: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  navBar: {
    backgroundColor: 'var(--pure-white)',
    borderBottom: '1px solid var(--border-subtle)',
  },
  navInner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '1rem',
    paddingTop: '0.75rem',
    paddingBottom: '0.75rem',
  },
  logoLink: {
    display: 'inline-flex',
    alignItems: 'center',
    textDecoration: 'none',
    flexShrink: 0,
  },
  desktopNav: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.75rem',
  },
  navLink: {
    fontFamily: 'var(--font-heading)',
    fontSize: '0.975rem',
    fontWeight: 600,
    color: 'var(--deep-teal)',
    textDecoration: 'none',
    padding: '0.35rem 0',
    borderBottom: '2px solid transparent',
  },
  navLinkActive: {
    borderBottomColor: 'var(--golden-sunshine)',
  },
  ctaButton: {
    marginLeft: '0.25rem',
  },
  mobileControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  menuBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 42,
    height: 42,
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--pure-white)',
    color: 'var(--deep-teal)',
    cursor: 'pointer',
  },
  mobileDrawer: {
    borderTop: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--pure-white)',
    padding: '1rem 0 1.25rem',
  },
  mobileDrawerInner: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  mobileLink: {
    fontFamily: 'var(--font-heading)',
    fontWeight: 600,
    fontSize: '1.0625rem',
    color: 'var(--deep-teal)',
    textDecoration: 'none',
    padding: '0.7rem 0.75rem',
    borderRadius: 'var(--radius-sm)',
  },
  mobileLinkActive: {
    backgroundColor: 'var(--warm-ivory)',
  },
};
