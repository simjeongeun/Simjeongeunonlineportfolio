import { Fragment, useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { Navigation } from './Navigation';
import { InteractiveArtwork } from './InteractiveArtwork';
import { motion } from 'motion/react';
import { Settings, UserCog } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useNav } from '../lib/nav';
import { scrollToSection } from '../lib/scroll';
import { EditableText } from './admin/EditableText';
import { AdminLoginModal } from './admin/AdminLoginModal';
import { AccountManagerModal } from './admin/AccountManagerModal';
import { WorkSection } from './sections/WorkSection';
import { AboutSection } from './sections/AboutSection';
import { ContactSection } from './sections/ContactSection';
import { GenericSection } from './sections/GenericSection';

export function MainPortfolio() {
  const [activeSection, setActiveSection] = useState('');
  const [loginOpen, setLoginOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const { isAdmin, signOut } = useAuth();
  const { items: navItems } = useNav();
  const { hash } = useLocation();

  useEffect(() => {
    // The active item is the last section whose top has passed the upper third.
    const handleScroll = () => {
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let current = '';
      for (const item of navItems) {
        const element = document.getElementById(item.id);
        if (!element) continue;
        if (atBottom || element.getBoundingClientRect().top <= window.innerHeight * 0.35) {
          current = item.id;
        }
      }
      setActiveSection(current);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [navItems]);

  // Arriving from a project page with "/#work".
  useEffect(() => {
    if (!hash) return;
    const id = decodeURIComponent(hash.slice(1));
    const go = () => scrollToSection(id, 'auto');
    const frame = requestAnimationFrame(go);
    // Fonts and late content can still move the section; correct once, unless
    // the visitor has started scrolling.
    const retry = setTimeout(go, 500);
    const stop = () => clearTimeout(retry);
    window.addEventListener('wheel', stop, { once: true, passive: true });
    window.addEventListener('touchstart', stop, { once: true, passive: true });
    return () => {
      cancelAnimationFrame(frame);
      stop();
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
    };
  }, [hash]);

  const renderSection = (id: string) => {
    switch (id) {
      case 'work':
        return <WorkSection />;
      case 'about':
        return <AboutSection />;
      case 'contact':
        return <ContactSection />;
      default: {
        const item = navItems.find((n) => n.id === id);
        if (!item) return null;
        return <GenericSection item={item} />;
      }
    }
  };

  return (
    <div className="relative w-full min-h-screen bg-white">
      <Navigation activeSection={activeSection} />

      <main>
      {/* Hero Section */}
      <section className="relative w-full h-[100svh] min-h-[480px] bg-white overflow-hidden">
        <InteractiveArtwork />

        <motion.div
          className="absolute top-1/2 -translate-y-1/2 left-6 sm:left-10 md:left-16 lg:left-32 z-10"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          <p
            className="text-[#1A1A1A] text-left"
            style={{
              fontFamily: "Inter, 'Pretendard Variable', Pretendard, sans-serif",
              fontWeight: 800,
              letterSpacing: '0.08em',
            }}
          >
            <EditableText
              contentKey="hero.title"
              defaultValue="PORTFOLIO"
              as="span"
              className="block text-[48px] sm:text-[64px] md:text-[80px] lg:text-[112px]"
            />
          </p>
        </motion.div>

        <motion.div
          className="absolute right-6 sm:right-10 md:right-16 bottom-12 z-10"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <EditableText
            contentKey="hero.name"
            defaultValue="SIM JEONG EUN"
            as="h1"
            className="text-[#1A1A1A] whitespace-nowrap"
            style={{
              fontFamily: "Inter, 'Pretendard Variable', Pretendard, sans-serif",
              fontWeight: 300,
              fontSize: '24px',
              letterSpacing: '0.2em',
              lineHeight: 1,
            }}
          />
        </motion.div>
      </section>

      {/* Sections rendered in nav order */}
      {navItems.map((item) => (
        <Fragment key={item.id}>{renderSection(item.id)}</Fragment>
      ))}

      </main>

      {/* Footer + admin controls */}
      <footer className="relative w-full bg-white px-6 sm:px-10 md:px-16 lg:px-32 pb-12">
        <div className="max-w-4xl mx-auto">
          <motion.div
            className="pt-8 border-t border-[#EEEEEE]"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            viewport={{ once: true }}
          >
            <EditableText
              contentKey="footer.copyright"
              layout={false}
              defaultValue="© 2026 Sim Jeong Eun. All rights reserved."
              as="p"
              className="text-[#999999] text-center block"
              style={{
                fontFamily: "Inter, 'Pretendard Variable', Pretendard, sans-serif",
                fontWeight: 300,
                fontSize: '14px',
              }}
            />

            <div className="flex justify-center mt-4 gap-2">
              {isAdmin ? (
                <>
                  <button
                    onClick={() => setAccountOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 text-[#1A1A1A] border border-[#DDDDDD] rounded-full hover:border-[#0057FF] hover:text-[#0057FF] transition-all duration-200"
                    style={{
                      fontFamily: "Inter, 'Pretendard Variable', Pretendard, sans-serif",
                      fontWeight: 500,
                      fontSize: '12px',
                      letterSpacing: '0.05em',
                    }}
                  >
                    <UserCog size={14} />
                    계정 관리
                  </button>
                  <button
                    onClick={() => {
                      void signOut();
                    }}
                    className="flex items-center gap-2 px-4 py-2 text-[#0057FF] border border-[#0057FF] rounded-full hover:bg-[#0057FF] hover:text-white transition-all duration-200"
                    style={{
                      fontFamily: "Inter, 'Pretendard Variable', Pretendard, sans-serif",
                      fontWeight: 500,
                      fontSize: '12px',
                      letterSpacing: '0.05em',
                    }}
                  >
                    <Settings size={14} />
                    관리자 모드 해제
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setLoginOpen(true)}
                  className="p-3 text-[#BBBBBB] hover:text-[#6B6B6B] transition-colors duration-200"
                  style={{
                    fontFamily: "Inter, 'Pretendard Variable', Pretendard, sans-serif",
                    fontWeight: 300,
                    fontSize: '12px',
                  }}
                  aria-label="관리자 로그인"
                >
                  <Settings size={14} />
                </button>
              )}
            </div>
          </motion.div>
        </div>
      </footer>

      <AdminLoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
      <AccountManagerModal open={accountOpen} onClose={() => setAccountOpen(false)} />
    </div>
  );
}
