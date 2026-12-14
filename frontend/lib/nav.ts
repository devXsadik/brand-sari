export const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'try-the-look', label: 'Try the Look' },
  { id: 'pick-a-silk', label: 'Pick a Silk' },
  { id: 'the-rack', label: 'The Rack' },
  { id: 'the-muse', label: 'The Muse' },
  { id: 'bridal', label: 'Bridal' },
  { id: 'the-weave', label: 'The Weave' },
] as const;

export const SECTION_IDS = NAV_LINKS.map((l) => l.id);
