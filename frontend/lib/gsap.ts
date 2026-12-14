'use client';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { useGSAP } from '@gsap/react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, Draggable, InertiaPlugin, useGSAP);
}

export { gsap, ScrollTrigger, Draggable, InertiaPlugin, useGSAP };

if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  (window as unknown as { gsap: typeof gsap }).gsap = gsap; // dev-only: handy in devtools
}
