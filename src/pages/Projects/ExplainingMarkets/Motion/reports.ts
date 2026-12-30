// Fictional releases for the header. Each price series starts at the open,
// followed by 24 five-minute closes in cents. Contest scores live in results.ts.
export const reports = [
  {
    ticker: 'NLR',
    paragraphs: [
      'Northline Rail reported record grain shipments. Third-quarter earnings rose to $1.32 per share, above estimates of $1.18.',
      'Two new routes open in October. We now expect to carry 8% more freight this year.',
    ],
    prices: [4200, 4244, 4215, 4265, 4291, 4252, 4301, 4369, 4415, 4378, 4391, 4336, 4305,
      4347, 4416, 4445, 4412, 4475, 4534, 4502, 4521, 4483, 4466, 4514, 4562],
  },
  {
    ticker: 'AOP',
    paragraphs: [
      'Alder Optics reported a 6% rise in second-quarter sales. Earnings of $0.74 per share matched estimates.',
      'A key customer delayed its next order. We now expect annual sales to grow 3%, down from our previous estimate of 9%.',
    ],
    prices: [5620, 5584, 5610, 5674, 5636, 5565, 5495, 5522, 5468, 5378, 5415, 5398, 5341,
      5292, 5314, 5374, 5408, 5367, 5295, 5267, 5284, 5221, 5165, 5190, 5137],
  },
  {
    ticker: 'BYM',
    paragraphs: [
      'Bayline Marine reported an 8% drop in fourth-quarter revenue after a shipyard strike delayed two deliveries.',
      'Both vessels have since left port. A new ferry contract brings our order book to a record $1.4 billion.',
    ],
    prices: [2900, 2857, 2875, 2804, 2770, 2797, 2756, 2698, 2661, 2727, 2754, 2725, 2782,
      2857, 2824, 2894, 2915, 2867, 2845, 2906, 2962, 2938, 2964, 3022, 2987],
  },
];

export type Report = typeof reports[number];
