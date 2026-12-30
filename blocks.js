// and where the big decks project. Deck spans were measured from the plan drawings (tools/plans.py).
const all = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), EV = [2, 4, 6, 8, 10];
// block: [floors, plan file, [area of 01, area of 02, area of 03], type]
const T = {
  A: [[all(1, 10), 'A-1-10', [3119, 2681], ['5 BHK', '4 BHK']], [[11], 'A-11', [3141, 2681], ['6 BHK penthouse, lower level', '4 BHK']], [[12], 'A-12', [2168, 2681], ['6 BHK penthouse, upper level', '4 BHK']]],
  ...Object.fromEntries(['B', 'C'].map(k => [k, [[[1], k + '-1', [3254, 3254], '5 BHK'], [EV, k + '-e', [2902, 2902], '5 BHK'], [[3, 9], k + '-3_9', [3132, 3082], '5 BHK'], [[5, 7], k + '-5_7', [3061, 3022], '5 BHK'], [[11], k + '-11', [3267, 3273], '7 BHK penthouse, lower level'], [[12], k + '-12', [2557, 2533], '7 BHK penthouse, upper level']]])),
  ...Object.fromEntries(['D', 'E'].map(k => [k, [[[1, 11], k + '-1_11', [2172, 2152], '4 BHK'], [[...EV, 12], k + '-e', [1984, 1911], '4 BHK'], [[3, 9], k + '-3_9', [2053, 2078], '4 BHK'], [[5, 7], k + '-5_7', [2152, 1989], '4 BHK']]])),
  F: [[all(1, 10), 'F-1-10', [2422, 2398, 2420], '4 BHK'], [[11], 'F-11', [2437, 2398, 2420], ['5 BHK penthouse, lower level', '5 BHK penthouse, lower level', '4 BHK']], [[12], 'F-12', [1661, 1742, 2420], ['5 BHK penthouse, upper level', '5 BHK penthouse, upper level', '4 BHK']]],
  G: [[[1], 'G-1', [2422, 2814], '4 BHK'], [EV, 'G-e', [2422, 2398], '4 BHK'], [[3, 9], 'G-3_9', [2422, 2590], '4 BHK'], [[5, 7], 'G-5_7', [2422, 2559], '4 BHK'], [[11], 'G-11', [2447, 2821], '5 BHK penthouse, lower level'], [[12], 'G-12', [1661, 1849], '5 BHK penthouse, upper level']],
  H: [[[1], 'H-1', [2835, 2814], '4 BHK'], [EV, 'H-e', [2422, 2398], '4 BHK'], [[3, 9], 'H-3_9', [2662, 2590], '4 BHK'], [[5, 7], 'H-5_7', [2583, 2559], '4 BHK'], [[11], 'H-11', [2857, 2821], '5 BHK penthouse, lower level'], [[12], 'H-12', [1858, 1849], '5 BHK penthouse, upper level']],
  I: [[[1], 'I-1', [2839, 2814], '4 BHK'], [EV, 'I-e', [2422, 2398], '4 BHK'], [[3, 9], 'I-3_9', [2668, 2578], '4 BHK'], [[5, 7], 'I-5_7', [2580, 2559], '4 BHK'], [[11], 'I-11', [2857, 2809], '5 BHK penthouse, lower level'], [[12], 'I-12', [1769, 1849], '5 BHK penthouse, upper level']],
  J: [[all(1, 10), 'J-1-10', [2533, 2497], '4 BHK'], [[11], 'J-11', [2541, 2487], '5 BHK penthouse, lower level'], [[12], 'J-12', [1790, 1641], '5 BHK penthouse, upper level']],
  K: [[[1], 'K-1', [3434, 3417], '5 BHK'], [EV, 'K-e', [3178, 3162], '5 BHK'], [[3], 'K-3', [3248, 3229], '5 BHK'], [[5, 9], 'K-5_9', [3305, 3287], '5 BHK'], [[7], 'K-7', [3365, 3346], '5 BHK'], [[11], 'K-11', [3454, 3438], '7 BHK penthouse, lower level'], [[12], 'K-12', [2459, 2476], '7 BHK penthouse, upper level']],
  L: [[all(1, 10), 'L-1-10', [2077, 2251], '4 BHK'], [[11], 'L-11', [2098, 2282], '5 BHK penthouse, lower level'], [[12], 'L-12', [1553, 1342], '5 BHK penthouse, upper level']],
  M: [[[1], 'MN-1', [2309, 2308], '4 BHK'], [EV, 'MN-e', [2089, 2088], '4 BHK'], [[3, 9], 'MN-3_9', [2254, 2257], '4 BHK'], [[5, 7], 'MN-5_7', [2205, 2195], '4 BHK'], [[11], 'MN-11', [2330, 2329], '5 BHK penthouse, lower level'], [[12], 'MN-12', [1542, 1553], '5 BHK penthouse, upper level']],
  O: [[all(1, 12), 'O-1-12', [2079, 2077], '4 BHK']],
  P: [[[1], 'P-1', [3441, 3426], '5 BHK'], [EV, 'P-e', [3191, 3170], '5 BHK'], [[3], 'P-3', [3258, 3240], '5 BHK'], [[5, 9], 'P-5_9', [3308, 3300], '5 BHK'], [[7], 'P-7', [3375, 3357], '5 BHK'], [[11], 'P-11', [3449, 3468], '7 BHK penthouse, lower level'], [[12], 'P-12', [2394, 2735], '7 BHK penthouse, upper level']],
}; T.N = T.M;
export function floorInfo(b, f) { const r = T[b].find(r => r[0].includes(f)); return { file: r[1], area: r[2], type: r[2].map((_, i) => Array.isArray(r[3]) ? r[3][i] : r[3]) }; }
export const typesOf = b => [...new Set(T[b].flatMap(r => [r[3]].flat()).map(t => t.replace(/ penthouse.*/, '')))];
export const penthouse = b => !'ODE'.includes(b);

const full = [[0, 1]], sp = (o3, o5, o7 = o5, o9 = o3) => ({ 1: full, 3: o3, 5: o5, 7: o7, 9: o9, 11: full });
// per building wing, in the order used in campus.js: [face, projection in ft, spans by floor]; spans run west to east or north to south
export const DECKS = {
  B: [['s', 6, sp([[0, .555]], [[0, .388]])], ['s', 6, sp([[0, .683]], [[0, .486]])]],
  D: [['w', 5.7, sp([[.54, 1]], [[.54, 1]])], ['w', 5.7, sp([[.33, 1]], [[.7, 1]])]],
  E: [['w', 5.7, sp([[.31, 1]], [[.68, 1]])], ['w', 5.7, sp([[.6, 1]], [[0, .45], [.62, 1]])]],
  G: [['n', 6, sp([[0, .235], [.715, 1]], [[.595, 1]])], null],
  H: [['n', 6, sp([[0, .24], [.715, 1]], [[.595, 1]])], ['s', 6, sp([[0, .395], [.755, 1]], [[0, .395]])]],
  K: [['e', 4.8, sp([[0, .3]], [[0, .51]], [[0, .73]], [[0, .51]])], ['e', 4.8, sp([[0, .27]], [[0, .485]], [[0, .715]], [[0, .485]])]],
  M: [['n', 6.2, sp([[.257, 1]], [[.466, 1]])], ['n', 6.2, sp([[.257, 1]], [[.526, 1]])]],
  P: [['w', 4.8, sp([[.735, 1]], [[.51, 1]], [[.3, 1]], [[.51, 1]])], ['w', 4.8, sp([[.715, 1]], [[.525, 1]], [[.27, 1]], [[.525, 1]])]],
}; DECKS.C = DECKS.B; DECKS.I = DECKS.H; DECKS.N = DECKS.M;

// Bays along each face, in feet: g glazed room, L living room set back behind its deck, w white panel with louvres (bathrooms), t taupe wall
const rev = a => [...a].reverse(), GN = [['t', .8], ['g', 13], ['w', 7], ['g', 11.5], ['t', 1], ['L', 18.5], ['t', 1], ['g', 15.5], ['t', .8]], GS = [['t', .8], ['g', 15.5], ['t', 1], ['L', 18.5], ['t', 1], ['g', 11.5], ['w', 7], ['g', 13], ['t', .8]];
const GW = [['t', 11], ['w', 8], ['g', 9], ['w', 8], ['t', 3]], GE = [['t', 11], ['w', 9], ['g', 14], ['t', 3]];
const MN = [['t', .8], ['g', 15.5], ['t', 1.7], ['L', 19.3], ['t', .8]], ON = [['t', .8], ['L', 20.3], ['t', 1.8], ['g', 14.3], ['t', .9]], MS1 = [['t', 1.5], ['g', 14.8], ['t', 3.2], ['g', 10], ['w', 8.5]], MS2 = [['t', 1.5], ['g', 14.8], ['w', 9.7], ['g', 10.9], ['t', 1.2]];
const MW = [['t', 14], ['w', 15.8], ['g', 9], ['w', 8.6], ['t', 15.4]], OW = [['t', 5.3], ['g', 12.3], ['w', 12.1], ['g', 9], ['w', 8.6], ['t', 15.4]], MI = [['t', 34.8], ['g', 8], ['t', 20]];
const KE = [['t', .8], ['g', 14], ['t', 1], ['L', 22], ['t', 1], ['g', 13], ['t', .8]], KW = [['t', 2], ['g', 9], ['w', 6], ['g', 12], ['w', 6], ['g', 13], ['t', 2]], KN = [['t', 22], ['w', 9], ['g', 10], ['w', 9], ['t', 22]];
const DW = [['t', .8], ['g', 11.5], ['w', 6], ['L', 16], ['t', .8]], DW2 = [['t', .8], ['g', 11.5], ['t', 1], ['L', 14.6], ['t', 1], ['g', 11.5], ['t', .8]], DE = [['t', 1], ['g', 12], ['w', 7], ['g', 12], ['t', 1]], DN = [['t', 16], ['g', 9], ['w', 7], ['g', 10], ['t', 16]];
export const BAYS = {
  A: [{ n: [['t', 1], ['g', 14], ['w', 14], ['g', 14], ['t', 1]], e: [['t', 1], ['g', 14], ['w', 8], ['g', 13], ['t', 1], ['L', 20], ['t', 1]], w: [['t', 16], ['w', 10], ['g', 12], ['t', 22]], s: [['t', 1]] }, { n: [['g', 16], ['w', 8], ['t', 40]], e: [['t', 1], ['L', 21], ['t', 1], ['g', 16], ['t', 1]], s: [['t', 1], ['g', 12], ['w', 8], ['g', 12], ['w', 7], ['g', 14], ['w', 7], ['g', 13], ['t', 1]], w: [['g', 14], ['w', 8], ['g', 14], ['t', 1]] }],
  B: [{ s: [['t', .8], ['g', 17], ['t', 1], ['L', 22], ['t', 1], ['g', 13], ['t', .8]], n: [['t', 1], ['g', 12], ['w', 15], ['g', 13], ['g', 14], ['t', 1]], w: [['t', 20], ['w', 5], ['g', 8], ['w', 8], ['t', 20]], e: [['t', 1]] }, { s: [['t', .8], ['g', 13], ['t', 1], ['L', 22], ['t', 1], ['g', 17], ['t', .8]], n: [['t', 1], ['g', 14], ['g', 13], ['w', 15], ['g', 12], ['t', 1]], e: [['t', 20], ['w', 5], ['g', 8], ['w', 8], ['t', 20]], w: [['t', 1]] }],
  D: [{ w: DW, e: DE, n: DN, s: [['t', 1]] }, { w: DW2, e: DE, n: [['t', 1]], s: [['t', 1]] }],
  E: [{ w: DW2, e: DE, n: [['t', 1]], s: [['t', 1]] }, { w: rev(DW), e: DE, s: DN, n: [['t', 1]] }],
  F: [{ n: GN, s: [['t', 1]], w: GW, e: [['t', 1]] }, { s: GS, n: [['t', 1]], w: rev(GW), e: rev(GE) }, { n: [['t', 1], ['g', 13], ['w', 13], ['g', 13], ['t', 1]], s: [['t', 1], ['g', 14], ['t', 1], ['L', 21], ['t', 1]], e: [['t', 8], ['g', 14], ['w', 8], ['L', 28], ['t', 1]], w: [['t', 1]] }],
  G: [{ n: GN, s: [['t', 1]], w: GW, e: GE }, { s: GS, n: [['t', 1]], w: rev(GW), e: rev(GE) }],
  J: [{ n: GN, s: [['t', 1]], w: GW, e: GE }, { s: [['t', .8], ['g', 13], ['w', 7], ['g', 12], ['t', 1], ['L', 20.5], ['t', 1], ['g', 17], ['t', .8]], n: [['t', 1]], w: rev(GW), e: rev(GE) }],
  K: [{ e: KE, w: KW, n: KN, s: [['t', 1]] }, { e: KE, w: KW, s: KN, n: [['t', 1]] }],
  L: [{ n: ON, s: rev(MS2), w: OW, e: MI }, { n: rev(ON), s: rev(MS1), e: MW, w: MI }],
  M: [{ n: MN, s: MS1, w: MW, e: MI }, { n: rev(MN), s: rev(MS2), e: MW, w: MI }],
  O: [{ n: ON, s: MS1, w: OW, e: MI }, { n: rev(ON), s: rev(MS2), e: OW, w: MI }],
  P: [{ w: rev(KE), e: KW, n: KN, s: [['t', 1]] }, { w: KE, e: KW, s: KN, n: [['t', 1]] }],
}; BAYS.C = BAYS.B; BAYS.H = BAYS.I = BAYS.G; BAYS.N = BAYS.M;
