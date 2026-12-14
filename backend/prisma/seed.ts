/**
 * RESHAM seed — categories, 33 products, 8 looks, 8 stories, muse media, marquee, weave offer, admin.
 *
 * Images point at the frontend's generated media route (/media/<kind>?...), which renders
 * on-brand SVG illustrations so the site works without a photo shoot. In Phase 4 the admin
 * panel replaces these with Cloudinary uploads (absolute URLs).
 */
import { PrismaClient, ProductType } from '@prisma/client';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

const prisma = new PrismaClient();

type Pattern = 'jamdani' | 'check' | 'plain' | 'zari' | 'stripe' | 'buti';

const media = (kind: string, params: Record<string, string | number>) =>
  `/media/${kind}?${new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))}`;

const hex = (c: string) => c.replace('#', '');

// ---------------------------------------------------------------- categories
const categories = [
  { name: 'Jamdani', slug: 'jamdani' },
  { name: 'Rajshahi Silk', slug: 'rajshahi-silk' },
  { name: 'Katan', slug: 'katan' },
  { name: 'Tangail', slug: 'tangail' },
  { name: 'Muslin', slug: 'muslin' },
  { name: 'Bridal', slug: 'bridal' },
];

// ---------------------------------------------------------------- sarees + lehengas
type Drape = {
  name: string;
  slug: string;
  type?: ProductType;
  category: string;
  fabric: string;
  price: number;
  comparePrice?: number;
  card: string; // bright Pick-a-Silk background
  saree: string; // body colour
  border: string; // border / zari colour
  pattern: Pattern;
  colors: string[];
  tags: string[];
  bridal?: boolean;
  description: string;
};

const drapes: Drape[] = [
  {
    name: 'Sindoor', slug: 'sindoor', category: 'rajshahi-silk', fabric: 'Rajshahi Silk',
    price: 18500, comparePrice: 21000, card: '#e0312b', saree: '#b3121f', border: '#e9b949', pattern: 'buti',
    colors: ['red', 'gold'], tags: ['zari', 'festive'],
    description: 'Vermilion Rajshahi silk with a fine gold buti field and a temple border. Warm, ceremonial and light on the shoulder.',
  },
  {
    name: 'Monsoon Teal', slug: 'monsoon-teal', category: 'jamdani', fabric: 'Jamdani',
    price: 24500, card: '#0f8b8d', saree: '#0b6e70', border: '#f2d27a', pattern: 'jamdani',
    colors: ['teal', 'gold'], tags: ['handwoven'],
    description: 'Hand-loomed Dhakai Jamdani in the colour of the river in rain. Floating motifs are inlaid thread by thread over eight weeks.',
  },
  {
    name: 'Koorai Check', slug: 'koorai-check', category: 'tangail', fabric: 'Tangail Cotton',
    price: 9800, card: '#f2a900', saree: '#d98e04', border: '#7a1020', pattern: 'check',
    colors: ['mustard', 'maroon'], tags: ['checked', 'everyday'],
    description: 'A Tangail check in turmeric and maroon, woven loose so it breathes through a Dhaka summer.',
  },
  {
    name: 'Magenta Shot Silk', slug: 'magenta-shot-silk', category: 'katan', fabric: 'Katan Silk',
    price: 21500, card: '#d6247a', saree: '#b0145f', border: '#f0b429', pattern: 'zari',
    colors: ['magenta', 'gold'], tags: ['zari'],
    description: 'Shot katan that turns from magenta to plum as you move. Heavy zari border, soft hand.',
  },
  {
    name: 'Kesar Gold', slug: 'kesar-gold', category: 'bridal', fabric: 'Benarasi Silk',
    price: 68500, comparePrice: 74000, card: '#e9a23b', saree: '#c9821f', border: '#7a0c2e', pattern: 'zari',
    colors: ['saffron', 'maroon'], tags: ['zari', 'bridal'], bridal: true,
    description: 'Saffron Benarasi with a dense kadhua jaal in silver-core zari. Made for the holud and the vows after.',
  },
  {
    name: 'Neel Akash', slug: 'neel-akash', category: 'muslin', fabric: 'Muslin',
    price: 32000, card: '#2c4bd6', saree: '#2238a8', border: '#e9e2d0', pattern: 'stripe',
    colors: ['indigo', 'ivory'], tags: ['handwoven', 'heritage'],
    description: 'Revived Dhakai muslin, 300 count, dyed in natural indigo. So fine it folds into the palm.',
  },
  {
    name: 'Champa', slug: 'champa', category: 'jamdani', fabric: 'Jamdani',
    price: 15800, card: '#f5c518', saree: '#e0ad0b', border: '#c8102e', pattern: 'jamdani',
    colors: ['yellow', 'red'], tags: ['handwoven', 'festive'],
    description: 'Spring-yellow half-silk Jamdani with a crimson anchal of champa flowers.',
  },
  {
    name: 'Shapla Pink', slug: 'shapla-pink', category: 'tangail', fabric: 'Tangail Cotton',
    price: 8900, card: '#ff6f91', saree: '#e85479', border: '#2b2b35', pattern: 'stripe',
    colors: ['pink', 'black'], tags: ['everyday'],
    description: 'Water-lily pink Tangail with a black and white stripe border. Easy, light, all day.',
  },
  {
    name: 'Raat Rani', slug: 'raat-rani', category: 'katan', fabric: 'Katan Silk',
    price: 27500, card: '#4b33b8', saree: '#2e1f78', border: '#e9b949', pattern: 'buti',
    colors: ['midnight', 'gold'], tags: ['zari', 'evening'],
    description: 'Midnight katan scattered with gold raat-rani blossoms. For evenings that run late.',
  },
  {
    name: 'Lal Benarasi', slug: 'lal-benarasi', category: 'bridal', fabric: 'Benarasi Silk',
    price: 85000, comparePrice: 92000, card: '#c8102e', saree: '#9c0d1f', border: '#e9b949', pattern: 'zari',
    colors: ['red', 'gold'], tags: ['zari', 'bridal'], bridal: true,
    description: 'The red Benarasi, done properly: pure zari shikargah border, a pallu woven over a month.',
  },
  {
    name: 'Sabuj Bagan', slug: 'sabuj-bagan', category: 'rajshahi-silk', fabric: 'Rajshahi Silk',
    price: 19800, card: '#1f9d55', saree: '#157a40', border: '#f2d27a', pattern: 'buti',
    colors: ['green', 'gold'], tags: ['festive'],
    description: 'Garden-green Rajshahi silk with tiny mango buti and a narrow gold edge.',
  },
  {
    name: 'Galli Sindoor', slug: 'galli-sindoor', category: 'rajshahi-silk', fabric: 'Georgette Silk',
    price: 16500, card: '#ef3e36', saree: '#c8102e', border: '#ffd27a', pattern: 'plain',
    colors: ['crimson', 'gold'], tags: ['evening'],
    description: 'Fluid georgette silk in old-city vermilion, edged in a hair-thin gold piping.',
  },
  {
    name: 'Chand Muslin', slug: 'chand-muslin', category: 'muslin', fabric: 'Muslin',
    price: 45000, card: '#8a6cf0', saree: '#e9e2f5', border: '#b8a14a', pattern: 'jamdani',
    colors: ['ivory', 'lavender'], tags: ['handwoven', 'heritage'],
    description: 'Moonlight-ivory muslin with jamdani stars. One weaver, one saree, eleven weeks.',
  },
  {
    name: 'Komola', slug: 'komola', category: 'katan', fabric: 'Katan Silk',
    price: 22800, card: '#ff7a1a', saree: '#e35d0b', border: '#5a0f2e', pattern: 'zari',
    colors: ['orange', 'plum'], tags: ['zari', 'festive'],
    description: 'Tangerine katan with a deep plum and zari border. Loud, in the best way.',
  },
  {
    name: 'Shahi Zari', slug: 'shahi-zari', category: 'bridal', fabric: 'Benarasi Silk',
    price: 120000, card: '#7a0c2e', saree: '#5e0a24', border: '#e9b949', pattern: 'zari',
    colors: ['wine', 'gold'], tags: ['zari', 'bridal', 'heirloom'], bridal: true,
    description: 'Heirloom wine Benarasi, all-over gold jaal. Comes in a hand-painted keepsake box.',
  },
  {
    name: 'Gamcha Check', slug: 'gamcha-check', category: 'tangail', fabric: 'Tangail Cotton',
    price: 7500, card: '#2f6fdf', saree: '#2457b5', border: '#e0312b', pattern: 'check',
    colors: ['blue', 'red'], tags: ['checked', 'everyday'],
    description: 'The village gamcha check, grown up into a saree. Blue, red, unbothered.',
  },
  {
    name: 'Rangoli Lehenga', slug: 'rangoli-lehenga', type: 'LEHENGA', category: 'bridal', fabric: 'Raw Silk',
    price: 56000, card: '#e8336d', saree: '#c21d55', border: '#e9b949', pattern: 'zari',
    colors: ['rani pink', 'gold'], tags: ['zari', 'bridal'], bridal: true,
    description: 'Rani-pink raw-silk lehenga with a gota and zari hem, can-can lined.',
  },
  {
    name: 'Jaal Lehenga', slug: 'jaal-lehenga', type: 'LEHENGA', category: 'katan', fabric: 'Katan Silk',
    price: 48000, card: '#13a39a', saree: '#0e7f78', border: '#f2d27a', pattern: 'jamdani',
    colors: ['jade', 'gold'], tags: ['zari', 'festive'],
    description: 'Jade katan lehenga with an all-over jaal. Pairs with any of our full-sleeve blouses.',
  },
];

// ---------------------------------------------------------------- blouses
type Blouse = { name: string; slug: string; color: string; trim: string; sleeve: 'full' | 'half'; price: number; colors: string[]; extra?: string[] };
const blouses: Blouse[] = [
  { name: 'Zari Full-Sleeve Blouse', slug: 'zari-full-sleeve-blouse', color: '#d4a537', trim: '#7a0c2e', sleeve: 'full', price: 4800, colors: ['gold'], extra: ['zari'] },
  { name: 'Crimson Half-Sleeve Blouse', slug: 'crimson-half-sleeve-blouse', color: '#c8102e', trim: '#e9b949', sleeve: 'half', price: 2800, colors: ['red'] },
  { name: 'Kalo Half-Sleeve Blouse', slug: 'kalo-half-sleeve-blouse', color: '#22222b', trim: '#e9b949', sleeve: 'half', price: 2500, colors: ['black'] },
  { name: 'Maroon Velvet Full-Sleeve Blouse', slug: 'maroon-velvet-full-sleeve-blouse', color: '#6b0f1a', trim: '#e9b949', sleeve: 'full', price: 4200, colors: ['maroon'] },
  { name: 'Teal Brocade Full-Sleeve Blouse', slug: 'teal-brocade-full-sleeve-blouse', color: '#0b6e70', trim: '#f2d27a', sleeve: 'full', price: 3900, colors: ['teal'], extra: ['zari'] },
  { name: 'Gold Tissue Half-Sleeve Blouse', slug: 'gold-tissue-half-sleeve-blouse', color: '#e3b85a', trim: '#8c1c2b', sleeve: 'half', price: 3200, colors: ['gold'] },
];

// ---------------------------------------------------------------- jewellery + accessories
type Piece = { name: string; slug: string; type: ProductType; kind: string; color: string; price: number; desc: string; bridal?: boolean };
const pieces: Piece[] = [
  { name: 'Kundan Choker', slug: 'kundan-choker', type: 'JEWELLERY', kind: 'necklace', color: '#e9b949', price: 6800, desc: 'Gold-plated kundan choker with ruby drops.', bridal: true },
  { name: 'Temple Necklace', slug: 'temple-necklace', type: 'JEWELLERY', kind: 'necklace', color: '#d9a441', price: 5400, desc: 'Long temple necklace with lakshmi coins.' },
  { name: 'Pearl Layered Mala', slug: 'pearl-layered-mala', type: 'JEWELLERY', kind: 'necklace', color: '#efe6d2', price: 3900, desc: 'Three strands of freshwater pearls.' },
  { name: 'Gold Jhumka', slug: 'gold-jhumka', type: 'JEWELLERY', kind: 'earrings', color: '#e9b949', price: 2400, desc: 'Bell jhumkas with a pearl fringe.' },
  { name: 'Chandbali Earrings', slug: 'chandbali-earrings', type: 'JEWELLERY', kind: 'earrings', color: '#c8102e', price: 2900, desc: 'Crescent chandbalis set with red stones.' },
  { name: 'Shakha-Pola Set', slug: 'shakha-pola-set', type: 'JEWELLERY', kind: 'bangles', color: '#c8102e', price: 1800, desc: 'Conch-white and coral-red bangles, gold capped.', bridal: true },
  { name: 'Gold Churi Stack', slug: 'gold-churi-stack', type: 'JEWELLERY', kind: 'bangles', color: '#e9b949', price: 2200, desc: 'Twelve textured gold-tone churis.' },
  { name: 'Gold Kamarbandh', slug: 'gold-kamarbandh', type: 'ACCESSORY', kind: 'belt', color: '#e9b949', price: 3600, desc: 'Hinged waist belt with filigree panels.', bridal: true },
  { name: 'Silver Kamarbandh', slug: 'silver-kamarbandh', type: 'ACCESSORY', kind: 'belt', color: '#cfd3da', price: 3100, desc: 'Oxidised silver waist chain with ghungroo.' },
];

// ---------------------------------------------------------------- looks (saree, blouse, necklace, earrings, belt, bangles)
const looks = [
  { name: 'Sindoor Evening', slug: 'sindoor-evening', saree: 'sindoor', blouse: 'zari-full-sleeve-blouse', necklace: 'kundan-choker', earrings: 'gold-jhumka', belt: 'gold-kamarbandh', bangles: 'shakha-pola-set', skin: '#c98d6a', pose: 1 },
  { name: 'Monsoon Teal', slug: 'monsoon-teal-look', saree: 'monsoon-teal', blouse: 'gold-tissue-half-sleeve-blouse', necklace: 'temple-necklace', earrings: 'gold-jhumka', belt: 'gold-kamarbandh', bangles: 'gold-churi-stack', skin: '#b57a57', pose: 2 },
  { name: 'Tangail Morning', slug: 'tangail-morning', saree: 'koorai-check', blouse: 'kalo-half-sleeve-blouse', necklace: 'pearl-layered-mala', earrings: 'chandbali-earrings', belt: 'silver-kamarbandh', bangles: 'gold-churi-stack', skin: '#d29b75', pose: 3 },
  { name: 'Magenta Hour', slug: 'magenta-hour', saree: 'magenta-shot-silk', blouse: 'gold-tissue-half-sleeve-blouse', necklace: 'kundan-choker', earrings: 'chandbali-earrings', belt: 'gold-kamarbandh', bangles: 'gold-churi-stack', skin: '#a86f4f', pose: 4 },
  { name: 'Holud Bride', slug: 'holud-bride', saree: 'kesar-gold', blouse: 'maroon-velvet-full-sleeve-blouse', necklace: 'kundan-choker', earrings: 'gold-jhumka', belt: 'gold-kamarbandh', bangles: 'shakha-pola-set', skin: '#c98d6a', pose: 2 },
  { name: 'Indigo Muslin', slug: 'indigo-muslin', saree: 'neel-akash', blouse: 'kalo-half-sleeve-blouse', necklace: 'pearl-layered-mala', earrings: 'gold-jhumka', belt: 'silver-kamarbandh', bangles: 'gold-churi-stack', skin: '#b57a57', pose: 1 },
  { name: 'Raat Rani', slug: 'raat-rani-look', saree: 'raat-rani', blouse: 'zari-full-sleeve-blouse', necklace: 'temple-necklace', earrings: 'chandbali-earrings', belt: 'gold-kamarbandh', bangles: 'gold-churi-stack', skin: '#d29b75', pose: 3 },
  { name: 'Lal Benarasi Bride', slug: 'lal-benarasi-bride', saree: 'lal-benarasi', blouse: 'crimson-half-sleeve-blouse', necklace: 'kundan-choker', earrings: 'gold-jhumka', belt: 'gold-kamarbandh', bangles: 'shakha-pola-set', skin: '#a86f4f', pose: 4 },
];

// ---------------------------------------------------------------- stories
const stories = [
  { title: 'Galli Sindoor', subtitle: 'Old-city lanes', fabricLabel: 'GEORGETTE SILK', product: 'galli-sindoor', pose: 1, description: 'Shot between the brass shops of Shankhari Bazar at golden hour. Vermilion that holds its own against the street.' },
  { title: 'Monsoon Teal', subtitle: 'Rain on the Buriganga', fabricLabel: 'DHAKAI JAMDANI', product: 'monsoon-teal', pose: 2, description: 'Jamdani on a wet ghat, the motifs floating like the boats behind. Eight weeks on the loom.' },
  { title: 'Koorai Check', subtitle: 'Tangail mornings', fabricLabel: 'HANDLOOM COTTON', product: 'koorai-check', pose: 3, description: 'Turmeric checks woven in Pathrail, worn the way the weavers’ daughters wear them.' },
  { title: 'Kesar Gold', subtitle: 'The holud night', fabricLabel: 'BENARASI SILK', product: 'kesar-gold', pose: 4, description: 'Saffron Benarasi under marigold strings. Silver-core zari that catches every candle.' },
  { title: 'Raat Rani', subtitle: 'After the lamps', fabricLabel: 'KATAN SILK', product: 'raat-rani', pose: 1, description: 'Midnight katan and a rooftop in Puran Dhaka. Gold blossoms that only show in the light.' },
  { title: 'Shapla Pink', subtitle: 'Pond season', fabricLabel: 'TANGAIL COTTON', product: 'shapla-pink', pose: 2, description: 'Light enough for August, pink enough for the lilies. A Tangail you will live in.' },
  { title: 'Champa', subtitle: 'Spring market', fabricLabel: 'HALF-SILK JAMDANI', product: 'champa', pose: 3, description: 'Yellow Jamdani through the Boishakh crowds, crimson anchal over one shoulder.' },
  { title: 'Chand Muslin', subtitle: 'Moonlit courtyard', fabricLabel: 'DHAKAI MUSLIN', product: 'chand-muslin', pose: 4, description: 'Ivory muslin, almost air. Eleven weeks for one weaver to finish one saree.' },
];

const marquee = [
  { label: 'PURE ZARI', text: 'Silver-core zari woven into every border' },
  { label: 'THE RACK', text: 'Browse the full rail of silks' },
  { label: 'BRIDAL', text: 'Heirloom silks for the day that matters' },
  { label: 'THE LOOMS', text: 'Handwoven in Tangail, one saree at a time' },
  { label: 'TRY THE LOOK', text: 'Eight looks, styled head to toe' },
];

async function main() {
  console.log('Seeding RESHAM…');

  // wipe (order matters for FKs)
  await prisma.$transaction([
    prisma.lookItem.deleteMany(),
    prisma.look.deleteMany(),
    prisma.story.deleteMany(),
    prisma.cartItem.deleteMany(),
    prisma.wishlistItem.deleteMany(),
    prisma.product.deleteMany(),
    prisma.category.deleteMany(),
    prisma.museMedia.deleteMany(),
    prisma.marqueeItem.deleteMany(),
    prisma.testimonial.deleteMany(),
    prisma.weaveOffer.deleteMany(),
  ]);

  const cat: Record<string, string> = {};
  for (const [i, c] of categories.entries()) {
    const created = await prisma.category.create({ data: { ...c, sortOrder: i } });
    cat[c.slug] = created.id;
  }

  const productId: Record<string, string> = {};
  let sort = 0;

  for (const d of drapes) {
    const p = { s: hex(d.saree), b: hex(d.border), pat: d.pattern };
    const kind = d.type === 'LEHENGA' ? 'lehenga' : 'saree';
    const created = await prisma.product.create({
      data: {
        name: d.name,
        slug: d.slug,
        type: d.type ?? 'SAREE',
        categoryId: cat[d.category],
        fabric: d.fabric,
        description: d.description,
        price: d.price,
        comparePrice: d.comparePrice,
        stock: d.bridal ? 3 : 8 + (sort % 7),
        colors: d.colors,
        cardColor: d.card,
        images: [
          media('saree', { ...p, kind, v: 1 }),
          media('model', { ...p, kind, pose: (sort % 4) + 1, crop: 'full' }),
          media('texture', p),
        ],
        cutoutImage: media('model', { ...p, kind, pose: (sort % 4) + 1 }),
        hangerImage: media('hanger', { ...p, kind }),
        fabricTexture: media('texture', p),
        tags: d.tags,
        isBridal: !!d.bridal,
        sortOrder: sort++,
      },
    });
    productId[d.slug] = created.id;
  }

  for (const b of blouses) {
    const p = { s: hex(b.color), b: hex(b.trim), sleeve: b.sleeve };
    const created = await prisma.product.create({
      data: {
        name: b.name,
        slug: b.slug,
        type: 'BLOUSE',
        fabric: b.extra?.includes('zari') ? 'Brocade' : 'Silk',
        description: `${b.sleeve === 'full' ? 'Full' : 'Half'}-sleeve blouse, tailored to measure within 5 days. Lined, with a deep back.`,
        price: b.price,
        stock: 15,
        colors: b.colors,
        images: [media('piece', { kind: 'blouse', c: hex(b.color), t: hex(b.trim), sleeve: b.sleeve })],
        hangerImage: media('hanger', { ...p, kind: 'blouse' }),
        tags: [`${b.sleeve}-sleeve`, ...(b.extra ?? [])],
        sortOrder: sort++,
      },
    });
    productId[b.slug] = created.id;
  }

  for (const pc of pieces) {
    const created = await prisma.product.create({
      data: {
        name: pc.name,
        slug: pc.slug,
        type: pc.type,
        description: pc.desc,
        price: pc.price,
        stock: 20,
        colors: [],
        images: [media('piece', { kind: pc.kind, c: hex(pc.color) })],
        tags: [pc.kind],
        isBridal: !!pc.bridal,
        sortOrder: sort++,
      },
    });
    productId[pc.slug] = created.id;
  }

  const drapeBySlug = Object.fromEntries(drapes.map((d) => [d.slug, d]));
  const blouseBySlug = Object.fromEntries(blouses.map((b) => [b.slug, b]));

  for (const [i, l] of looks.entries()) {
    const d = drapeBySlug[l.saree];
    const bl = blouseBySlug[l.blouse];
    const order = [l.saree, l.blouse, l.necklace, l.earrings, l.belt, l.bangles];
    await prisma.look.create({
      data: {
        name: l.name,
        slug: l.slug,
        sortOrder: i,
        description: `${d.name} ${d.fabric.toLowerCase()} styled with a ${bl.name.toLowerCase()}, head to toe.`,
        modelImage: media('model', {
          s: hex(d.saree), b: hex(d.border), pat: d.pattern, bl: hex(bl.color),
          sleeve: bl.sleeve, k: hex(l.skin), pose: l.pose, jewel: 1,
        }),
        items: { create: order.map((slug, position) => ({ productId: productId[slug], position })) },
      },
    });
  }

  for (const [i, s] of stories.entries()) {
    const d = drapeBySlug[s.product];
    await prisma.story.create({
      data: {
        title: s.title,
        subtitle: s.subtitle,
        fabricLabel: s.fabricLabel,
        description: s.description,
        mediaUrl: media('photo', { s: hex(d.saree), b: hex(d.border), pat: d.pattern, bg: hex(d.card), pose: s.pose, r: '9x16' }),
        mediaType: 'IMAGE',
        productId: productId[s.product],
        sortOrder: i,
      },
    });
  }

  // Muse: main film (column 0) + two photo columns
  await prisma.museMedia.create({
    data: {
      type: 'IMAGE', column: 0, sortOrder: 0, alt: 'RESHAM — Feel the drape (film poster)',
      url: media('photo', { s: '9c0d1f', b: 'e9b949', pat: 'zari', bg: '6b0f1a', pose: 2, r: '16x9' }),
    },
  });
  const museDrapes = drapes.filter((d) => d.type !== 'LEHENGA').slice(0, 12);
  for (const [i, d] of museDrapes.entries()) {
    await prisma.museMedia.create({
      data: {
        type: 'IMAGE',
        column: (i % 2) + 1,
        sortOrder: i,
        alt: `${d.name} ${d.fabric}`,
        url: media('photo', { s: hex(d.saree), b: hex(d.border), pat: d.pattern, bg: hex(d.card), pose: (i % 4) + 1, r: '3x4' }),
      },
    });
  }

  await prisma.marqueeItem.createMany({ data: marquee.map((m, i) => ({ ...m, sortOrder: i })) });
  // PLACEHOLDER quotes so the home page is not empty: replace them with real customer words in /admin/testimonials
  await prisma.testimonial.createMany({
    data: [
      { quote: 'My grandmother cried when she touched the border. She said it felt like the Benarasi she wore at her own wedding.', name: 'Nusrat', detail: 'Bride · Kesar Gold, Benarasi' },
      { quote: 'They draped me for the holud, the wedding and the bou-bhat. Three looks, one fitting, not one pin out of place.', name: 'Tasnim', detail: 'Bride · Lal Benarasi' },
      { quote: 'The Jamdani is lighter than anything I own and somehow it looks better every time I wear it.', name: 'Farzana', detail: 'Monsoon Teal, Jamdani' },
    ].map((t, i) => ({ ...t, sortOrder: i })),
  });
  await prisma.weaveOffer.create({ data: { requiredCount: 3, discountPercent: 10, active: true } });

  const email = process.env.ADMIN_EMAIL ?? 'admin@resham.test';
  const password = process.env.ADMIN_PASSWORD ?? 'Resham@2026';
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { name: 'RESHAM Admin', email, passwordHash: await bcrypt.hash(password, 12), role: 'ADMIN' },
  });

  const count = await prisma.product.count();
  console.log(`✓ ${categories.length} categories, ${count} products, ${looks.length} looks, ${stories.length} stories`);
  console.log(`✓ admin: ${email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
