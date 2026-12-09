// Product data for the ghee shop. Prices and figures are placeholders for the concept brand.

export type Container = 'glass' | 'steel';

export type GheeVariant = {
  id: string;
  container: Container;
  sizeMl: number;
  label: string;
  price: number; // rupees
};

export const ghee = {
  name: 'Bilona ghee',
  tagline: 'Cultured, hand-churned, slow-cooked.',
  description:
    'Curd set overnight in clay pots, churned by hand at dawn, and the butter warmed slowly over a low flame until it turns gold and smells of home.',
  // Placeholder process figure; replace with the farm's real number.
  milkPerKg: '25–30 L',
  variants: [
    { id: 'g250', container: 'glass', sizeMl: 250, label: '250 ml', price: 649 },
    { id: 'g500', container: 'glass', sizeMl: 500, label: '500 ml', price: 1199 },
    { id: 'g1000', container: 'glass', sizeMl: 1000, label: '1 L', price: 2099 },
    { id: 's1000', container: 'steel', sizeMl: 1000, label: '1 L', price: 2149 },
    { id: 's2000', container: 'steel', sizeMl: 2000, label: '2 L', price: 3999 },
    { id: 's5000', container: 'steel', sizeMl: 5000, label: '5 L', price: 9699 },
  ] satisfies GheeVariant[],
};

export const containerInfo: Record<Container, { name: string; note: string }> = {
  glass: { name: 'Glass jar', note: 'See the grain of the ghee. Best for the kitchen shelf.' },
  steel: { name: 'Steel dolchi', note: 'The traditional steel can. Best for larger families and gifting.' },
};

export const formatPrice = (rupees: number) => `₹${rupees.toLocaleString('en-IN')}`;
