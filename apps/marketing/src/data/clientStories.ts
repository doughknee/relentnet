export const studies = [
  {
    slug: 'cambridge-building-group',
    name: 'Cambridge Building Group',
    industry: 'Commercial construction',
    sector: 'Construction',
    systemType: 'Marketing site + AP automation',
    headline: 'Invoices that file themselves.',
    outcome:
      'A credibility-first front door, plus an AP pipeline that reads vendor invoices, routes PM approval, and posts them to QuickBooks with the PDF and project attached.',
    statValue: 'Email → QBO',
    statDesc: 'Hands-off invoice pipeline across hundreds of active projects.',
    image: '/case-studies/cambridge-building-group/hero.webp',
    imageHeight: 1000,
    imageAlt: 'Cambridge Building Group site',
  },
  {
    slug: 'scrollr',
    name: 'Scrollr',
    industry: 'Consumer software',
    sector: 'Consumer software',
    systemType: 'Cross-platform desktop product',
    headline: 'From brittle extension to real product.',
    outcome:
      'A complete rebuild: native desktop app, decoupled architecture, and a plugin model that lets new data sources ship without touching the core.',
    statValue: '1 → 3',
    statDesc:
      'One Chrome extension became native apps on macOS, Windows, and Linux.',
    image: '/case-studies/scrollr/hero-sports-dark.webp',
    imageHeight: 954,
    imageAlt: 'Scrollr desktop ticker',
  },
  {
    slug: 'courtcommand',
    name: 'CourtCommand',
    industry: 'Sports technology',
    sector: 'Sports tech',
    systemType: 'Real-time tournament platform',
    headline: 'Live pickleball, one operating layer.',
    outcome:
      'Tournaments, leagues, live scoring, and broadcast overlays on a Go + Redis core built to stay in sync under game-day pressure.',
    statValue: '170+',
    statDesc: 'API endpoints behind brackets, scoring, and broadcast graphics.',
    image: '/case-studies/courtcommand/hero.webp',
    imageHeight: 1000,
    imageAlt: 'CourtCommand platform',
  },
  {
    slug: 'vm-homes',
    name: 'VM Homes',
    industry: 'Real estate',
    sector: 'Real estate',
    systemType: 'MLS-integrated search platform',
    headline: 'A storefront that earns trust quietly.',
    outcome:
      'Premium buyer experience with live MLS inventory inside the brand, so buyers never get bounced to a generic portal.',
    statValue: '6 markets',
    statDesc:
      'MLS-synced search across Tampa Bay, from downtown St. Pete to the Gulf beaches.',
    image: '/case-studies/vm-homes/hero.webp',
    imageHeight: 1000,
    imageAlt: 'VM Homes property search',
  },
] as const
