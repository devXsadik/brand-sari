/**
 * On-brand SVG illustrations that stand in for photography until real assets are
 * uploaded through the admin (Phase 4). Served by app/media/[kind]/route.ts.
 *
 * kinds:
 *   model    full-body draped figure, transparent  (s, b, pat, bl, sleeve, k, pose, jewel, kind)
 *   saree    product shot of a folded saree/lehenga (s, b, pat, kind)
 *   hanger   garment on a wire hanger, transparent  (s, b, pat, kind=saree|blouse|lehenga, sleeve)
 *   texture  seamless 256px fabric tile             (s, b, pat)
 *   piece    jewellery / blouse thumbnail           (kind, c, t, sleeve)
 *   photo    editorial photo with backdrop          (s, b, pat, bg, pose, r=9x16|3x4|16x9)
 */

type P = Record<string, string | undefined>;
type Pattern = 'jamdani' | 'check' | 'plain' | 'zari' | 'stripe' | 'buti';

const HEX = /^[0-9a-f]{3,8}$/i;
const col = (v: string | undefined, fallback: string) => (v && HEX.test(v) ? `#${v}` : fallback);
const int = (v: string | undefined, fallback: number, min: number, max: number) => {
  const n = Number.parseInt(v ?? '', 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const pat = (v: string | undefined): Pattern =>
  (['jamdani', 'check', 'plain', 'zari', 'stripe', 'buti'] as const).includes(v as Pattern) ? (v as Pattern) : 'plain';

function shade(hex: string, amt: number) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6);
  const n = Number.parseInt(full, 16);
  const ch = (shift: number) => {
    const c = (n >> shift) & 255;
    const v = amt < 0 ? c * (1 + amt) : c + (255 - c) * amt;
    return Math.round(Math.min(255, Math.max(0, v)));
  };
  return `#${[ch(16), ch(8), ch(0)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

// ------------------------------------------------------------------ shared defs
function patternDef(id: string, p: Pattern, b: string, unit = 1) {
  const u = (n: number) => n * unit;
  switch (p) {
    case 'buti':
      return `<pattern id="${id}" width="${u(32)}" height="${u(32)}" patternUnits="userSpaceOnUse">
        <g fill="${b}"><circle cx="${u(16)}" cy="${u(16)}" r="${u(2.6)}"/><circle cx="${u(16)}" cy="${u(11.5)}" r="${u(1.3)}"/><circle cx="${u(16)}" cy="${u(20.5)}" r="${u(1.3)}"/><circle cx="${u(11.5)}" cy="${u(16)}" r="${u(1.3)}"/><circle cx="${u(20.5)}" cy="${u(16)}" r="${u(1.3)}"/>
        <circle cx="0" cy="0" r="${u(1.2)}"/><circle cx="${u(32)}" cy="0" r="${u(1.2)}"/><circle cx="0" cy="${u(32)}" r="${u(1.2)}"/><circle cx="${u(32)}" cy="${u(32)}" r="${u(1.2)}"/></g></pattern>`;
    case 'jamdani':
      return `<pattern id="${id}" width="${u(32)}" height="${u(32)}" patternUnits="userSpaceOnUse">
        <path d="M${u(16)} ${u(5)} L${u(27)} ${u(16)} L${u(16)} ${u(27)} L${u(5)} ${u(16)} Z" fill="none" stroke="${b}" stroke-width="${u(1.4)}" opacity=".85"/>
        <path d="M${u(16)} ${u(11)} L${u(21)} ${u(16)} L${u(16)} ${u(21)} L${u(11)} ${u(16)} Z" fill="${b}" opacity=".9"/>
        <g fill="${b}" opacity=".7"><circle cx="0" cy="0" r="${u(1.5)}"/><circle cx="${u(32)}" cy="0" r="${u(1.5)}"/><circle cx="0" cy="${u(32)}" r="${u(1.5)}"/><circle cx="${u(32)}" cy="${u(32)}" r="${u(1.5)}"/></g></pattern>`;
    case 'check':
      return `<pattern id="${id}" width="${u(64)}" height="${u(64)}" patternUnits="userSpaceOnUse">
        <g stroke="${b}" fill="none"><path d="M0 ${u(2)} H${u(64)} M${u(2)} 0 V${u(64)}" stroke-width="${u(5)}" opacity=".75"/>
        <path d="M0 ${u(32)} H${u(64)} M${u(32)} 0 V${u(64)}" stroke-width="${u(1.4)}" opacity=".55"/>
        <path d="M0 ${u(10)} H${u(64)} M${u(10)} 0 V${u(64)}" stroke-width="${u(1)}" opacity=".4"/></g></pattern>`;
    case 'stripe':
      return `<pattern id="${id}" width="${u(16)}" height="${u(16)}" patternUnits="userSpaceOnUse">
        <path d="M${u(8)} 0 V${u(16)}" stroke="${b}" stroke-width="${u(1.1)}" opacity=".5"/></pattern>`;
    case 'zari':
      return `<pattern id="${id}" width="${u(32)}" height="${u(32)}" patternUnits="userSpaceOnUse">
        <path d="M0 ${u(16)} L${u(16)} 0 L${u(32)} ${u(16)} L${u(16)} ${u(32)} Z" fill="none" stroke="${b}" stroke-width="${u(1.3)}" opacity=".8"/>
        <circle cx="${u(16)}" cy="${u(16)}" r="${u(3.2)}" fill="${b}" opacity=".9"/>
        <path d="M${u(16)} ${u(10)} V${u(22)} M${u(10)} ${u(16)} H${u(22)}" stroke="${b}" stroke-width="${u(0.8)}" opacity=".6"/></pattern>`;
    default:
      return `<pattern id="${id}" width="${u(8)}" height="${u(8)}" patternUnits="userSpaceOnUse"></pattern>`;
  }
}

/** Silk sheen: vertical light/dark bands, like folds catching a window. */
const sheenDef = (id: string) => `<linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0">
  <stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset=".22" stop-color="#fff" stop-opacity=".2"/>
  <stop offset=".38" stop-color="#000" stop-opacity=".06"/><stop offset=".55" stop-color="#fff" stop-opacity=".14"/>
  <stop offset=".78" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>`;

const zariDef = (id: string, b: string) => `<linearGradient id="${id}" x1="0" x2="1" y1="0" y2="1">
  <stop offset="0" stop-color="${shade(b, -0.25)}"/><stop offset=".45" stop-color="${shade(b, 0.35)}"/>
  <stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${shade(b, -0.3)}"/></linearGradient>`;

const fabric = (d: string, s: string, patId: string, sheenId: string, extra = '') =>
  `<path d="${d}" fill="${s}" ${extra}/><path d="${d}" fill="url(#${patId})"/><path d="${d}" fill="url(#${sheenId})"/>`;

const svg = (w: number, h: number, body: string, defs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${defs}</defs>${body}</svg>`;

// ------------------------------------------------------------------ model figure (400×1000)
interface ModelOpts {
  s: string;
  b: string;
  pat: Pattern;
  bl: string;
  sleeve: 'full' | 'half';
  k: string;
  pose: number;
  jewel: boolean;
  lehenga: boolean;
  idp: string;
}

function modelGroup(o: ModelOpts) {
  const { s, b, bl, k, idp } = o;
  const P = `${idp}p`;
  const SH = `${idp}sh`;
  const Z = `${idp}z`;
  const SK = `${idp}sk`;
  const hair = '#1d1418';
  const kDark = shade(k, -0.22);
  const gold = '#e2b24a';

  const defs =
    patternDef(P, o.pat, b) +
    sheenDef(SH) +
    zariDef(Z, b) +
    `<linearGradient id="${SK}" x1="0" x2="1"><stop offset="0" stop-color="${kDark}"/><stop offset=".45" stop-color="${k}"/><stop offset="1" stop-color="${kDark}"/></linearGradient>`;

  // arm paths per pose: [left, right]
  const arms: Record<number, [string, string]> = {
    1: ['M146 198 Q122 300 124 440', 'M254 198 Q278 300 276 440'],
    2: ['M146 198 Q104 262 138 336', 'M254 198 Q278 300 276 440'],
    3: ['M146 198 Q122 300 124 440', 'M254 198 Q306 262 266 330'],
    4: ['M146 198 Q100 270 150 342', 'M254 198 Q300 270 250 342'],
  };
  const [la, ra] = arms[o.pose] ?? arms[1];
  const end = (d: string) => d.split(' ').slice(-2).map(Number) as [number, number];
  const [lx, ly] = end(la);
  const [rx, ry] = end(ra);
  const sleeveDash = o.sleeve === 'full' ? '90 100' : '38 100';

  const skirt = o.lehenga
    ? 'M150 336 C120 520 80 760 52 955 L348 955 C320 760 280 520 250 336 Z'
    : 'M150 336 C142 520 122 760 108 955 L292 955 C278 760 258 520 250 336 Z';
  const hem = o.lehenga ? 'M58 900 L342 900 L348 955 L52 955 Z' : 'M113 902 L287 902 L292 955 L108 955 Z';
  const hemTop = o.lehenga ? 900 : 902;

  const pleats = Array.from({ length: 7 }, (_, i) => {
    const x0 = 186 + i * 5;
    const x1 = (o.lehenga ? 120 : 160) + i * (o.lehenga ? 26 : 14);
    return `<path d="M${x0} 380 Q${(x0 + x1) / 2 + 3} 680 ${x1} 950" stroke="#000" stroke-opacity=".16" stroke-width="2" fill="none"/>`;
  }).join('');

  // pallu across torso + falling behind the right shoulder (or dupatta for lehenga)
  const palluBand = 'M146 372 L192 340 L274 196 L246 178 Z';
  const palluFall = 'M262 186 C300 262 312 452 304 648 L272 652 C274 462 262 302 246 200 Z';

  const jewel = o.jewel
    ? `<path d="M182 168 Q200 206 218 168" stroke="${gold}" stroke-width="5" fill="none" stroke-linecap="round"/>
       <path d="M186 176 Q200 222 214 176" stroke="${gold}" stroke-width="3" fill="none" stroke-dasharray="1 5" stroke-linecap="round"/>
       <circle cx="200" cy="200" r="7" fill="${gold}"/><circle cx="200" cy="200" r="3.2" fill="#c8102e"/>
       <circle cx="171" cy="132" r="4" fill="${gold}"/><path d="M166 138 Q171 152 176 138 Z" fill="${gold}"/>
       <circle cx="229" cy="132" r="4" fill="${gold}"/><path d="M224 138 Q229 152 234 138 Z" fill="${gold}"/>
       <rect x="${lx - 13}" y="${ly - 20}" width="26" height="6" rx="3" fill="${gold}"/><rect x="${lx - 13}" y="${ly - 12}" width="26" height="5" rx="2.5" fill="#c8102e"/>
       <rect x="${rx - 13}" y="${ry - 20}" width="26" height="6" rx="3" fill="${gold}"/><rect x="${rx - 13}" y="${ry - 12}" width="26" height="5" rx="2.5" fill="#c8102e"/>
       <path d="M148 332 L252 332 L251 346 L149 346 Z" fill="url(#${Z})"/><path d="M152 339 H248" stroke="#fff" stroke-opacity=".5" stroke-dasharray="2 6"/>`
    : '';

  const body = `
  <g>
    <ellipse cx="200" cy="964" rx="${o.lehenga ? 150 : 100}" ry="10" fill="#000" opacity=".12"/>
    <circle cx="200" cy="62" r="28" fill="${hair}"/>
    <path d="${la}" stroke="url(#${SK})" stroke-width="24" stroke-linecap="round" fill="none"/>
    <path d="${ra}" stroke="url(#${SK})" stroke-width="24" stroke-linecap="round" fill="none"/>
    <circle cx="${lx}" cy="${ly}" r="13" fill="${k}"/><circle cx="${rx}" cy="${ry}" r="13" fill="${k}"/>
    <path d="${la}" stroke="${bl}" stroke-width="29" stroke-linecap="round" fill="none" pathLength="100" stroke-dasharray="${sleeveDash}"/>
    <path d="${ra}" stroke="${bl}" stroke-width="29" stroke-linecap="round" fill="none" pathLength="100" stroke-dasharray="${sleeveDash}"/>
    <rect x="187" y="138" width="26" height="40" rx="10" fill="${kDark}"/>
    <path d="M150 278 L250 278 L252 342 L148 342 Z" fill="url(#${SK})"/>
    <path d="M142 190 Q200 168 258 190 L262 246 Q258 270 252 286 L148 286 Q142 270 138 246 Z" fill="${bl}"/>
    <path d="M142 190 Q200 168 258 190 L262 246 Q258 270 252 286 L148 286 Q142 270 138 246 Z" fill="url(#${SH})" opacity=".6"/>
    <path d="M178 184 Q200 204 222 184" stroke="${shade(bl, -0.3)}" stroke-width="3" fill="none"/>
    ${fabric(skirt, s, P, SH)}
    ${pleats}
    <path d="${hem}" fill="url(#${Z})"/>
    <path d="M${o.lehenga ? 60 : 114} ${hemTop + 10} H${o.lehenga ? 340 : 286}" stroke="${shade(s, -0.3)}" stroke-width="2" stroke-dasharray="6 4"/>
    <path d="M${o.lehenga ? 62 : 116} ${hemTop + 40} H${o.lehenga ? 338 : 284}" stroke="${shade(b, 0.4)}" stroke-width="1.5"/>
    ${fabric(palluFall, s, P, SH)}
    <path d="M272 652 L304 648 L305 620 L273 624 Z" fill="url(#${Z})"/>
    ${fabric(palluBand, s, P, SH)}
    <path d="M146 372 L246 178" stroke="url(#${Z})" stroke-width="7" stroke-linecap="round"/>
    <path d="M192 340 L274 196" stroke="url(#${Z})" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="183" cy="962" rx="15" ry="7" fill="${kDark}"/><ellipse cx="217" cy="962" rx="15" ry="7" fill="${kDark}"/>
    <ellipse cx="200" cy="96" rx="33" ry="34" fill="${hair}"/>
    <ellipse cx="200" cy="112" rx="27" ry="34" fill="url(#${SK})"/>
    <path d="M173 96 Q200 64 227 96 Q214 80 200 80 Q186 80 173 96 Z" fill="${hair}"/>
    <circle cx="200" cy="100" r="2.6" fill="#c8102e"/>
    <path d="M200 78 V88" stroke="#c8102e" stroke-width="2" stroke-linecap="round"/>
    ${jewel}
  </g>`;

  return { defs, body };
}

function modelOpts(p: P, idp: string): ModelOpts {
  const s = col(p.s, '#b3121f');
  const b = col(p.b, '#e9b949');
  return {
    s,
    b,
    pat: pat(p.pat),
    bl: col(p.bl, shade(b, -0.15)),
    sleeve: p.sleeve === 'full' ? 'full' : 'half',
    k: col(p.k, '#c48a66'),
    pose: int(p.pose, 1, 1, 4),
    jewel: p.jewel === '1' || p.jewel === undefined,
    lehenga: p.kind === 'lehenga',
    idp,
  };
}

// ------------------------------------------------------------------ renderers
function model(p: P) {
  const m = modelGroup(modelOpts(p, 'm'));
  return svg(400, 1000, m.body, m.defs);
}

function saree(p: P) {
  const s = col(p.s, '#b3121f');
  const b = col(p.b, '#e9b949');
  const pt = pat(p.pat);
  const defs =
    patternDef('p', pt, b) +
    sheenDef('sh') +
    zariDef('z', b) +
    `<radialGradient id="bg" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#fbf8f4"/><stop offset="1" stop-color="#ece5dc"/></radialGradient>`;

  if (p.kind === 'lehenga') {
    const sk = 'M150 90 L250 90 L330 330 Q200 350 70 330 Z';
    return svg(400, 400, `<rect width="400" height="400" fill="url(#bg)"/><ellipse cx="200" cy="345" rx="140" ry="12" fill="#000" opacity=".1"/>
      ${fabric(sk, s, 'p', 'sh')}<path d="M150 90 L250 90 L252 108 L148 108 Z" fill="url(#z)"/>
      <path d="M86 300 Q200 318 314 300 L330 330 Q200 350 70 330 Z" fill="url(#z)"/>`, defs);
  }

  // folded saree stack: base fold, top fold, pallu corner
  const base = 'M70 150 Q70 130 90 130 L310 130 Q330 130 330 150 L330 300 Q330 320 310 320 L90 320 Q70 320 70 300 Z';
  const top = 'M90 108 Q90 92 106 92 L294 92 Q310 92 310 108 L310 240 L90 240 Z';
  return svg(
    400,
    400,
    `<rect width="400" height="400" fill="url(#bg)"/>
     <ellipse cx="200" cy="330" rx="150" ry="14" fill="#000" opacity=".12"/>
     ${fabric(base, shade(s, -0.12), 'p', 'sh')}
     <path d="M70 276 L330 276 L330 300 Q330 320 310 320 L90 320 Q70 320 70 300 Z" fill="url(#z)"/>
     ${fabric(top, s, 'p', 'sh')}
     <path d="M90 204 L310 204 L310 240 L90 240 Z" fill="url(#z)"/>
     <path d="M90 214 H310 M90 230 H310" stroke="${shade(s, -0.35)}" stroke-width="1.5" stroke-dasharray="5 4"/>
     <path d="M310 92 L310 180 L232 92 Z" fill="${shade(s, 0.12)}"/><path d="M310 92 L310 180 L232 92 Z" fill="url(#p)"/>
     <path d="M310 180 L232 92" stroke="url(#z)" stroke-width="8"/>
     <path d="M98 100 L300 100" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>`,
    defs,
  );
}

function hanger(p: P) {
  const s = col(p.s, '#b3121f');
  const b = col(p.b, '#e9b949');
  const kind = p.kind ?? 'saree';
  const defs = patternDef('p', pat(p.pat), b) + sheenDef('sh') + zariDef('z', b) +
    `<linearGradient id="metal" x1="0" x2="1"><stop offset="0" stop-color="#8b9099"/><stop offset=".5" stop-color="#e7e9ee"/><stop offset="1" stop-color="#7c818a"/></linearGradient>`;
  const hook = `<path d="M150 70 L150 44 C150 30 168 30 168 18 C168 6 150 2 142 10" stroke="url(#metal)" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M38 132 L150 70 L262 132" stroke="url(#metal)" stroke-width="6" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;

  let garment = '';
  if (kind === 'blouse') {
    const full = p.sleeve === 'full';
    const shape = full
      ? 'M70 128 L150 96 L230 128 L284 330 L246 342 L214 210 L214 330 L86 330 L86 210 L54 342 L16 330 Z'
      : 'M70 128 L150 96 L230 128 L262 214 L222 226 L214 210 L214 330 L86 330 L86 210 L78 226 L38 214 Z';
    garment = `${fabric(shape, s, 'p', 'sh')}<path d="M122 104 Q150 150 178 104" stroke="url(#z)" stroke-width="7" fill="none"/>
      <path d="M86 318 H214" stroke="url(#z)" stroke-width="10"/>`;
  } else if (kind === 'lehenga') {
    const sk = 'M104 160 L196 160 L282 640 Q150 668 18 640 Z';
    garment = `<path d="M110 160 L60 128 M190 160 L240 128" stroke="${shade(s, -0.2)}" stroke-width="4"/>
      ${fabric(sk, s, 'p', 'sh')}<path d="M104 160 L196 160 L198 182 L102 182 Z" fill="url(#z)"/>
      <path d="M28 598 Q150 622 272 598 L282 640 Q150 668 18 640 Z" fill="url(#z)"/>`;
  } else {
    const drape = 'M44 134 Q150 116 256 134 L262 612 Q150 640 44 612 Z';
    const tail = 'M196 140 L262 140 L270 664 Q236 676 204 664 Z';
    garment = `${fabric(drape, s, 'p', 'sh')}
      <path d="M44 566 Q150 594 262 566 L262 612 Q150 640 44 612 Z" fill="url(#z)"/>
      ${fabric(tail, shade(s, -0.08), 'p', 'sh')}
      <path d="M204 620 Q236 632 270 620 L270 664 Q236 676 204 664 Z" fill="url(#z)"/>
      <path d="M40 128 Q150 108 260 128 L260 158 Q150 140 40 158 Z" fill="${shade(s, -0.25)}"/>
      <path d="M40 152 Q150 134 260 152" stroke="url(#z)" stroke-width="4" fill="none"/>
      ${[80, 112, 148, 178].map((x) => `<path d="M${x} 162 Q${x - 4} 380 ${x + 2} 592" stroke="#000" stroke-opacity=".14" stroke-width="2" fill="none"/>`).join('')}`;
  }
  return svg(300, 700, `${garment}${hook}`, defs);
}

function texture(p: P) {
  const s = col(p.s, '#b3121f');
  const b = col(p.b, '#e9b949');
  const defs = patternDef('p', pat(p.pat), b);
  return svg(256, 256, `<rect width="256" height="256" fill="${s}"/><rect width="256" height="256" fill="url(#p)"/>`, defs);
}

function piece(p: P) {
  const c = col(p.c, '#e9b949');
  const t = col(p.t, '#8c1c2b');
  const kind = p.kind ?? 'necklace';
  const defs = zariDef('z', c) +
    `<radialGradient id="bg" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#fbf8f4"/><stop offset="1" stop-color="#ece5dc"/></radialGradient>`;
  let art = '';
  switch (kind) {
    case 'necklace': {
      const beads = Array.from({ length: 19 }, (_, i) => {
        const a = Math.PI * (0.08 + (i / 18) * 0.84);
        return `<circle cx="${200 - Math.cos(a) * 120}" cy="${110 + Math.sin(a) * 150}" r="${i % 3 === 0 ? 11 : 8}" fill="url(#z)"/>`;
      }).join('');
      art = `<path d="M80 110 Q200 390 320 110" stroke="url(#z)" stroke-width="4" fill="none"/>${beads}
        <path d="M200 262 L226 300 L200 344 L174 300 Z" fill="url(#z)"/><circle cx="200" cy="300" r="12" fill="#c8102e"/>`;
      break;
    }
    case 'earrings':
      art = [140, 260].map((x) => `<circle cx="${x}" cy="110" r="12" fill="url(#z)"/><path d="M${x} 122 V150" stroke="url(#z)" stroke-width="4"/>
        <path d="M${x - 46} 222 Q${x} 128 ${x + 46} 222 Z" fill="url(#z)"/>
        ${[-36, -18, 0, 18, 36].map((d) => `<circle cx="${x + d}" cy="${236 + Math.abs(d) * -0.2}" r="6" fill="#f3ede0"/>`).join('')}
        <circle cx="${x}" cy="186" r="8" fill="${t}"/>`).join('');
      break;
    case 'bangles':
      art = [0, 1, 2, 3].map((i) => `<ellipse cx="${150 + i * 34}" cy="210" rx="34" ry="96" fill="none" stroke="${i % 2 ? '#c8102e' : 'url(#z)'}" stroke-width="${i % 2 ? 12 : 16}"/>`).join('') +
        `<ellipse cx="166" cy="210" rx="34" ry="96" fill="none" stroke="#f6f1e6" stroke-width="10" opacity=".9"/>`;
      break;
    case 'belt':
      art = `<path d="M40 180 Q200 250 360 180 L360 220 Q200 290 40 220 Z" fill="url(#z)"/>
        ${[90, 145, 200, 255, 310].map((x, i) => `<circle cx="${x}" cy="${206 + (i === 2 ? 30 : i % 4 === 0 ? 5 : 22)}" r="${i === 2 ? 20 : 10}" fill="${i === 2 ? '#c8102e' : 'url(#z)'}" stroke="#fff" stroke-opacity=".5"/>`).join('')}
        ${Array.from({ length: 13 }, (_, i) => `<circle cx="${60 + i * 23.3}" cy="${232 + Math.sin((i / 12) * Math.PI) * 34}" r="4" fill="url(#z)"/>`).join('')}`;
      break;
    case 'blouse': {
      const full = p.sleeve === 'full';
      const shape = full
        ? 'M120 100 L200 78 L280 100 L330 300 L296 310 L262 190 L262 320 L138 320 L138 190 L104 310 L70 300 Z'
        : 'M120 100 L200 78 L280 100 L310 186 L274 198 L262 186 L262 320 L138 320 L138 186 L126 198 L90 186 Z';
      art = `<path d="${shape}" fill="${c}"/><path d="M172 84 Q200 130 228 84" stroke="${t}" stroke-width="8" fill="none"/>
        <path d="M138 306 H262" stroke="${t}" stroke-width="12"/><path d="${shape}" fill="#fff" opacity=".08"/>`;
      break;
    }
  }
  return svg(400, 400, `<rect width="400" height="400" fill="url(#bg)"/><ellipse cx="200" cy="350" rx="130" ry="10" fill="#000" opacity=".08"/>${art}`, defs);
}

function photo(p: P) {
  const ratio = p.r === '16x9' ? [1600, 900] : p.r === '3x4' ? [600, 800] : [540, 960];
  const [w, h] = ratio;
  const bg = col(p.bg, '#8c1c2b');
  const o = modelOpts({ ...p, jewel: '1' }, 'm');
  const m = modelGroup(o);
  const scale = (h * 0.9) / 1000;
  const mx = w / 2 - 200 * scale;
  const my = h - 1000 * scale - h * 0.02;

  const archW = Math.min(w * 0.7, 560);
  const ax = (w - archW) / 2;
  const ay = h * 0.12;
  const arch = (x: number, aw: number, op: number) =>
    `<path d="M${x} ${h} V${ay + aw / 2} A${aw / 2} ${aw / 2} 0 0 1 ${x + aw} ${ay + aw / 2} V${h} Z" fill="#fff" opacity="${op}"/>`;

  const extra =
    p.r === '16x9'
      ? `${arch(w * 0.06, archW * 0.75, 0.06)}${arch(w * 0.94 - archW * 0.75, archW * 0.75, 0.06)}
         <g transform="translate(${w * 0.2 - 200 * scale * 0.8} ${h - 1000 * scale * 0.8 - h * 0.02}) scale(${scale * 0.8})" opacity=".55">${modelGroup({ ...o, pose: 3, idp: 'l' }).body}</g>
         <g transform="translate(${w * 0.8 - 200 * scale * 0.8} ${h - 1000 * scale * 0.8 - h * 0.02}) scale(${scale * 0.8})" opacity=".55">${modelGroup({ ...o, pose: 4, idp: 'r' }).body}</g>`
      : '';
  const extraDefs = p.r === '16x9' ? modelGroup({ ...o, pose: 3, idp: 'l' }).defs + modelGroup({ ...o, pose: 4, idp: 'r' }).defs : '';

  const defs = `${m.defs}${extraDefs}
    <radialGradient id="bgr" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="${shade(bg, 0.25)}"/><stop offset=".6" stop-color="${bg}"/><stop offset="1" stop-color="${shade(bg, -0.45)}"/></radialGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
    <radialGradient id="vig" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
    <radialGradient id="sun" cx=".7" cy=".15" r=".5"><stop offset="0" stop-color="#fff3d6" stop-opacity=".45"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></radialGradient>`;

  return svg(
    w,
    h,
    `<rect width="${w}" height="${h}" fill="url(#bgr)"/>${arch(ax, archW, 0.1)}${extra}
     <rect y="${h * 0.78}" width="${w}" height="${h * 0.22}" fill="url(#floor)"/>
     <g transform="translate(${mx} ${my}) scale(${scale})">${m.body}</g>
     <rect width="${w}" height="${h}" fill="url(#sun)"/><rect width="${w}" height="${h}" fill="url(#vig)"/>`,
    defs,
  );
}

export const renderers: Record<string, (p: P) => string> = { model, saree, hanger, texture, piece, photo };
