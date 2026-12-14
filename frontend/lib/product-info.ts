/** Copy for the product page accordions, keyed by fabric / type. */

const CARE: Record<string, string[]> = {
  Jamdani: ['Dry clean only for the first three washes.', 'Fold along a different line each season so the motifs never crease.', 'Store wrapped in muslin, away from naphthalene.'],
  'Muslin': ['Hand wash cold with a mild soap, never wring.', 'Dry flat in the shade.', 'Iron on low with a press cloth.'],
  'Tangail Cotton': ['Hand or gentle machine wash, cold.', 'A little starch keeps the drape crisp.', 'Dry in the shade to protect the colour.'],
  default: ['Dry clean only — silk zari tarnishes with water and detergent.', 'Air it out for a day after wearing before you fold it.', 'Store in a cotton or muslin bag; refold every few months.'],
};

export function careFor(fabric: string | null) {
  return CARE[fabric ?? ''] ?? CARE.default;
}

const FABRIC_NOTE: Record<string, string> = {
  Jamdani: 'Woven on a pit loom in Rupganj, motif by motif, with a supplementary weft lifted by hand. A full saree takes two weavers six to ten weeks.',
  'Rajshahi Silk': 'Mulberry silk reeled and woven in Rajshahi. A soft lustre and a fall that settles close to the body.',
  'Katan Silk': 'Tightly twisted katan threads give a dense, heavy silk with a quiet sheen that holds zari beautifully.',
  'Tangail Cotton': 'Fine-count cotton from the Tangail looms, light enough for a Dhaka summer, crisp enough for a pujo morning.',
  Muslin: 'Our revival muslin is spun from 300-count yarn — almost weightless, slightly translucent, endlessly soft.',
  'Benarasi Silk': 'Pure silk with real silver-core zari, woven to order. Heavy, ceremonial and made to be handed down.',
  'Georgette Silk': 'Crinkled silk georgette that drapes fluidly and travels without creasing.',
  'Raw Silk': 'Slubbed raw silk with a matte, textured hand and a sculptural drape.',
};

export const fabricNote = (fabric: string | null) =>
  FABRIC_NOTE[fabric ?? ''] ?? 'Handwoven in Bangladesh and finished by hand in our Dhaka atelier.';

export function blouseNote(type: string) {
  if (type === 'SAREE') return 'Comes with an unstitched 0.8 m blouse piece in a matching colour. Our tailors can stitch it to your measurements in 5–7 days.';
  if (type === 'LEHENGA') return 'Includes a semi-stitched skirt (waist up to 40") and a 1 m dupatta. The choli fabric is unstitched.';
  if (type === 'BLOUSE') return 'Ready to wear in S–XL with 1.5" margins at the side seams for easy alterations.';
  return 'Arrives in a RESHAM keepsake box with a care card.';
}
