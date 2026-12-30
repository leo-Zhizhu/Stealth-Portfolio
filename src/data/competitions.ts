type CompetitionLink = { label: string; href: string };

export type Competition = {
  id: string;
  title: string;
  series: string;
  date: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  intro: string;
  links: CompetitionLink[];
};

function frc(id: string, entry: Omit<Competition, 'id' | 'series' | 'links'>): Competition {
  return {
    ...entry,
    id,
    series: 'FIRST Robotics',
    links: [
      { label: 'Event', href: `https://www.thebluealliance.com/event/${id}` },
      { label: 'Team 8015', href: 'https://www.thebluealliance.com/team/8015' },
    ],
  };
}

// Dial order. Keep a separate entry for every visit, even when two pins share a city.
export const competitions: Competition[] = [
  {
    id: 'icpc-gny-2026',
    title: 'Greater New York Regional',
    series: 'ICPC',
    date: 'Nov 2026',
    city: 'New York',
    country: 'US',
    lat: 40.756,
    lng: -73.986,
    intro: 'We placed in the top 20% and won the Performance Award for the best freshman/sophomore team.',
    links: [{ label: 'Contest', href: 'http://acmgnyr.org/year2026/' }],
  },
  {
    id: 'explaining-markets',
    title: 'Explaining Markets',
    series: 'Optiver',
    date: 'Oct – Dec 2026',
    city: 'Chicago',
    country: 'US',
    lat: 41.878,
    lng: -87.63,
    intro: 'My two agents forecast stock reactions to earnings reports. Tower placed 113th and Renaissance 122nd out of 373 entries.',
    links: [
      { label: 'Case study', href: '/projects/explaining-markets' },
      { label: 'Leaderboard', href: 'https://explainingmarkets.ai/leaderboard?period=2026Q4-CONTEST' },
    ],
  },
  {
    id: 'gemini-3',
    title: 'Gemini 3 Hackathon',
    series: 'Google',
    date: 'Feb 2026',
    city: 'Mountain View',
    country: 'US',
    lat: 37.386,
    lng: -122.084,
    intro: 'We built LangAlpha, a workspace where Gemini reads financial reports and charts, then picks up the research where you left off.',
    links: [
      { label: 'Hackathon', href: 'https://gemini3.devpost.com/' },
      { label: 'LangAlpha', href: 'https://devpost.com/software/langalpha' },
    ],
  },
  frc('2025cnsh', {
    title: 'Shanghai Regional',
    date: 'Mar 2025',
    city: 'Shanghai',
    country: 'CN',
    lat: 31.029,
    lng: 121.454,
    intro: 'Two weeks after competing in California, we brought our robot home to Shanghai for eight matches at East China Normal University.',
  }),
  frc('2025caph', {
    title: 'Hueneme Port Regional',
    date: 'Mar 2025',
    city: 'Port Hueneme',
    country: 'US',
    lat: 34.148,
    lng: -119.195,
    intro: 'We opened our season on the California coast. Alliance 5 picked us for the playoffs, where we reached the second round.',
  }),
  frc('2024xxcha', {
    title: 'World Robot Contest Championships',
    date: 'Aug 2024',
    city: 'Beijing',
    country: 'CN',
    lat: 39.8,
    lng: 116.5,
    intro: 'I spent three days in Beijing with the Cheetahs for the FRC China Offseason event at the Etrong exhibition center.',
  }),
  frc('2024cada', {
    title: 'Sacramento Regional',
    date: 'Mar 2024',
    city: 'Elk Grove',
    country: 'US',
    lat: 38.438,
    lng: -121.34,
    intro: 'Alliance 4 called our robot into the playoffs in Elk Grove. We made it to the third round.',
  }),
  frc('2023cnsh', {
    title: 'FRC Off-season China',
    date: 'Aug 2023',
    city: 'Shanghai',
    country: 'CN',
    lat: 31.02,
    lng: 121.46,
    intro: 'Back in Shanghai after the world championship, we captained a playoff alliance with Teams 9985 and 6304.',
  }),
  frc('2023new', {
    title: 'Newton Division',
    date: 'Apr 2023',
    city: 'Houston',
    country: 'US',
    lat: 29.752,
    lng: -95.357,
    intro: 'Our win in Istanbul took us to the FIRST Championship in Houston. We played ten matches in the Newton Division.',
  }),
  frc('2023tuis', {
    title: 'Istanbul Regional',
    date: 'Mar 2023',
    city: 'Istanbul',
    country: 'TR',
    lat: 41.107,
    lng: 29.025,
    intro: 'We won the regional with Teams 9077 and 7748 on Alliance 5, finishing the weekend with eleven wins and six losses.',
  }),
];
