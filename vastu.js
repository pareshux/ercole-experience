// Vastu direction: which way each room lies from the centre of the flat, and which way the door and balcony face.
// North is the top of the site plan. Points are pixels on the flat plan (flat 2 is flat 1 mirrored).
import { rectsOf } from './plan.js';
const CX = 701, CY = 815.5, DIR = ['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'];
const sector = (dx, dy) => Math.hypot(dx / 315, dy / 530) < .22 ? 'Centre' : DIR[Math.round((Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360 / 45) % 8];
export function vastuOf(v, b) {
  const R = rectsOf(v, b), m = v === 2 ? -1 : 1, mid = q => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2];
  const row = (id, name, short, p) => ({ id, name, short, p, dir: sector((p[0] - CX) * m, p[1] - CY) });
  const baths = [b === 'M' ? [508, 605] : [907, 584], [469, 712], [587, 712], [508, 1025]];
  return [
    { id: 'door', name: 'Main door', short: 'Door', p: [990, b === 'M' ? 662 : 681], dir: v === 1 ? 'East' : 'West', faces: true },
    row('kitchen', 'Kitchen', 'Kitchen', mid(R.kitchen)),
    row('bed1', 'Main bedroom', 'Main bed', mid(R.bed1)),
    row('living', 'Living room', 'Living', mid(R.living)),
    row('dining', 'Dining', 'Dining', mid(R.dining)),
    row('puja', 'Puja room', 'Puja', [856, 760]),
    row('bed2', 'Bedroom 2', 'Bed 2', mid(R.bed2)),
    row('bed3', 'Bedroom 3', 'Bed 3', mid(R.bed3)),
    row('bed4', 'Bedroom 4', 'Bed 4', mid(R.bed4)),
    row('bath1', 'Main bathroom', 'Bath', mid(R.bath1)),
    ...baths.map((p, i) => i === 2 ? row('b2', 'Powder room', 'Powder', p) : row('b' + i, 'Bathroom ' + [2, 3, 0, 4][i], 'Bath', p)),
    { id: 'deck', name: 'Balcony', short: 'Balcony', p: [b === 'M' ? 850 : 565, 343], dir: 'North', faces: true },
  ];
}
