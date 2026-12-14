'use client';
import { useEffect, useState } from 'react';

/**
 * Id of the section that contains a probe line at 40% of the viewport height.
 * Re-queries elements by id on every (rAF-throttled) scroll so it survives section
 * remounts (route changes, fast refresh) — an IntersectionObserver would keep
 * watching detached nodes.
 */
export function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string>(ids[0]);

  useEffect(() => {
    let raf = 0;
    const probe = () => {
      raf = 0;
      const line = window.innerHeight * 0.4;
      let current: string | undefined;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= line && r.bottom > line) current = id;
      }
      if (current) setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(probe);
    };
    probe();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ids]);

  return active;
}
