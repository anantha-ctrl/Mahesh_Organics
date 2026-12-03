import { useEffect, useState, useCallback } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import api from '../api/client';
import useLenis from './lib/useLenis';
import { IMG } from './lib/content';

import Navbar from '../components/Navbar';
import Hero from './components/Hero';
import BrandIntro from './components/BrandIntro';
import CategorySection from './components/CategorySection';
import PressCompare from './components/PressCompare';
import BestSeller from './components/BestSeller';
import FeaturedCollection from './components/FeaturedCollection';
import NewArrival from './components/NewArrival';
import BrandStory from './components/BrandStory';
import InstagramGallery from './components/InstagramGallery';
import Newsletter from './components/Newsletter';
import LandingFooter from './components/LandingFooter';
import ExportSection from './components/ExportSection';
import Seo from '../components/Seo';

export default function Landing() {
  useLenis(); // buttery smooth scroll for the whole page
  const [content, setContent] = useState(null); // admin-editable hero + story copy

  // Pull the live, admin-editable landing copy with real-time sync.
  const loadLanding = useCallback(() => {
    api.get('/api/landing', { params: { _t: Date.now() } })
      .then((r) => setContent(r.data.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadLanding();

    window.addEventListener('focus', loadLanding);
    window.addEventListener('store-settings-updated', loadLanding);

    let bc;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel('mahesh_organics_realtime');
        bc.onmessage = (e) => {
          if (e.data === 'store-settings-updated') loadLanding();
        };
      } catch (_) {}
    }

    // Light background refresh (admin edits in this browser sync instantly via events above).
    const timer = setInterval(() => { if (!document.hidden) loadLanding(); }, 60000);

    return () => {
      window.removeEventListener('focus', loadLanding);
      window.removeEventListener('store-settings-updated', loadLanding);
      if (bc) bc.close();
      clearInterval(timer);
    };
  }, [loadLanding]);

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });

  return (
    <div className="relative bg-[#FBF6EC] font-sans text-[#0F4A2A] antialiased">
      {/* Scroll progress bar */}
      <motion.div style={{ scaleX: progress }} className="fixed inset-x-0 top-0 z-[60] h-0.5 origin-left bg-gold-sheen" />

      <Seo org />
      <Navbar overlay />

      <main className="relative">
        <Hero content={content} />
        <CategorySection />
        <BrandIntro image={content?.intro_image} />

        {/* Why wood-pressed vs refined */}
        <PressCompare image={content?.men_image || IMG.men} />

        <BestSeller />
        <FeaturedCollection />
        <NewArrival image={content?.newarrival_image} />
        <BrandStory quote={content?.story_quote} />
        <InstagramGallery />
        <ExportSection />
        <Newsletter />
      </main>

      <LandingFooter />
    </div>
  );
}
