// The product line, each one made at a step of the story. Prices, sizes and figures are placeholders
// for the concept brand; confirm every claim with a real farm before using it.

export type ModelKind = 'bottle' | 'matka' | 'butter' | 'chaas' | 'paneer' | 'jar' | 'dolchi';

export type Variant = {
  id: string;
  label: string;
  price: number; // rupees
  model: ModelKind;
  /** Relative size of the pack, 1 = the one standing on the shelf. */
  scale: number;
};

export type Product = {
  id: string;
  name: string;
  /** The word on the farm, shown in Tiro italic. */
  local: string;
  /** Where in the story it is made. */
  from: { chapter: string; step: string };
  tagline: string;
  description: string;
  /** Colour of what is inside: the splash and highlight colour. */
  liquid: string;
  /** Is it a pour (droplets) or a solid (crumbs and flakes) when it lands. */
  splash: 'liquid' | 'solid';
  facts: string[];
  variants: Variant[];
};

export const catalog: Product[] = [
  {
    id: 'milk',
    name: 'A2 cow milk',
    local: 'Doodh',
    from: { chapter: '02', step: 'Milked at dawn, after the calf has had her fill' },
    tagline: 'This morning’s milk, in glass.',
    description: 'Milked by hand at first light, chilled within the hour and bottled in returnable glass. Nothing added, nothing taken out.',
    liquid: '#fbf8f0',
    splash: 'liquid',
    facts: ['Bottled within the hour', 'Returnable glass bottle', 'Delivered by 7 AM'],
    variants: [
      { id: 'milk-500', label: '500 ml', price: 48, model: 'bottle', scale: 0.82 },
      { id: 'milk-1000', label: '1 L', price: 90, model: 'bottle', scale: 1 },
    ],
  },
  {
    id: 'dahi',
    name: 'Matka dahi',
    local: 'Dahi',
    from: { chapter: '04', step: 'Set overnight in a clay matka' },
    tagline: 'Set in clay, overnight.',
    description: 'Boiled milk set with yesterday’s curd in an unglazed matka. The clay draws out a little water, so it sets thick and mild. Keep the pot.',
    liquid: '#f6f1e4',
    splash: 'solid',
    facts: ['Set in the pot it comes in', 'Thick, mild, spoonable', 'Return the matka for a refill'],
    variants: [
      { id: 'dahi-400', label: '400 g', price: 70, model: 'matka', scale: 0.85 },
      { id: 'dahi-1000', label: '1 kg', price: 160, model: 'matka', scale: 1 },
    ],
  },
  {
    id: 'makkhan',
    name: 'White butter',
    local: 'Makkhan',
    from: { chapter: '05', step: 'Churned by hand with the mathani' },
    tagline: 'Lifted straight off the churn.',
    description: 'Soft, unsalted white butter skimmed from the bilona at dawn, pressed into a clay dish on a banana leaf.',
    liquid: '#f8ebbf',
    splash: 'solid',
    facts: ['Unsalted, cultured', 'Packed in a clay dish', 'Keep cold, use within a week'],
    variants: [
      { id: 'makkhan-200', label: '200 g', price: 180, model: 'butter', scale: 0.85 },
      { id: 'makkhan-500', label: '500 g', price: 420, model: 'butter', scale: 1 },
    ],
  },
  {
    id: 'chaas',
    name: 'Masala chaas',
    local: 'Chaas',
    from: { chapter: '05', step: 'What is left in the matka after churning' },
    tagline: 'The churn’s second gift.',
    description: 'The buttermilk left behind when the makkhan is lifted, with roasted jeera, mint and a pinch of rock salt.',
    liquid: '#eef1df',
    splash: 'liquid',
    facts: ['Roasted jeera and mint', 'Made the same morning', 'Best within two days'],
    variants: [
      { id: 'chaas-250', label: '250 ml', price: 25, model: 'chaas', scale: 0.8 },
      { id: 'chaas-1000', label: '1 L', price: 80, model: 'chaas', scale: 1 },
    ],
  },
  {
    id: 'ghee',
    name: 'Bilona ghee',
    local: 'Ghee',
    from: { chapter: '06', step: 'Makkhan warmed slowly in an iron kadhai' },
    tagline: 'Sabr ka sona.',
    description: 'Curd set overnight, churned by hand at dawn, and the butter warmed slowly over a low flame until it turns gold and smells of home.',
    liquid: '#e9ab35',
    splash: 'liquid',
    facts: ['25–30 L of milk for one litre', 'Batch lab report with every jar', 'Glass jar or steel dolchi'],
    variants: [
      { id: 'ghee-g250', label: '250 ml jar', price: 649, model: 'jar', scale: 0.72 },
      { id: 'ghee-g500', label: '500 ml jar', price: 1199, model: 'jar', scale: 0.86 },
      { id: 'ghee-g1000', label: '1 L jar', price: 2099, model: 'jar', scale: 1 },
      { id: 'ghee-s1000', label: '1 L dolchi', price: 2149, model: 'dolchi', scale: 0.9 },
      { id: 'ghee-s2000', label: '2 L dolchi', price: 3999, model: 'dolchi', scale: 1.05 },
      { id: 'ghee-s5000', label: '5 L dolchi', price: 9699, model: 'dolchi', scale: 1.25 },
    ],
  },
  {
    id: 'paneer',
    name: 'Fresh paneer',
    local: 'Paneer',
    from: { chapter: '03', step: 'From the same morning’s boiled milk' },
    tagline: 'Pressed in muslin, still soft.',
    description: 'Whole milk brought to the boil and split with a little lemon, then pressed in muslin under a stone. Soft, milky, made to order.',
    liquid: '#f7f3e8',
    splash: 'solid',
    facts: ['Made to order each morning', 'Whole milk, lemon, nothing else', 'Use within three days'],
    variants: [
      { id: 'paneer-200', label: '200 g', price: 110, model: 'paneer', scale: 0.85 },
      { id: 'paneer-500', label: '500 g', price: 260, model: 'paneer', scale: 1 },
    ],
  },
];

export const findVariant = (id: string) => {
  for (const p of catalog) {
    const v = p.variants.find((x) => x.id === id);
    if (v) return { product: p, variant: v };
  }
  return null;
};

export const formatPrice = (rupees: number) => `₹${rupees.toLocaleString('en-IN')}`;

/** A pack shot of a variant's pack (rendered from the shelf's 3D model), for places without 3D. */
export const packImage = (model: ModelKind) => `/products/${model}.webp`;
