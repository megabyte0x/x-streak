const origin = 'https://xstreak.megabyte.sh';
const repository = 'https://github.com/megabyte0x/x-streak';

// Describe only capabilities visible on the page and supported by the extension.
// Ratings, user counts, and unverified rich-result claims do not belong here.
export function createStructuredData(version) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: 'X Streak',
        url: `${origin}/`,
        inLanguage: 'en',
      },
      {
        '@type': 'WebPage',
        '@id': `${origin}/#webpage`,
        url: `${origin}/`,
        name: 'X Streak — Free X (Twitter) Blocker & Streak Counter',
        description: 'A free, open-source Chrome and Brave extension to track time away from X (Twitter) and block distracting sites. Data stays on your device.',
        inLanguage: 'en',
        isPartOf: { '@id': `${origin}/#website` },
        mainEntity: { '@id': `${origin}/#extension` },
        primaryImageOfPage: { '@type': 'ImageObject', url: `${origin}/social.png`, width: 1200, height: 630 },
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${origin}/#extension`,
        name: 'X Streak',
        url: `${origin}/`,
        description: 'Track complete 24-hour periods away from X (Twitter), see a live streak timer, and block domains or URL prefixes you choose. No account, analytics, or browsing history saved.',
        applicationCategory: 'BrowserApplication',
        operatingSystem: 'Windows, macOS, Linux',
        softwareRequirements: 'Desktop Google Chrome or Brave with extension support',
        softwareVersion: version,
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', url: `${origin}/#install` },
        downloadUrl: `${origin}/downloads/x-streak.zip`,
        installUrl: `${origin}/#install`,
        image: `${origin}/icon.svg`,
        sameAs: [repository],
        creator: { '@type': 'Person', name: 'megabyte0x', url: 'https://github.com/megabyte0x' },
        featureList: [
          'Toolbar badge showing complete days away from X',
          'Live streak timer in the extension popup',
          'Optional blocklist for domains and URL prefixes',
          'Local-only streak and blocklist storage',
        ],
      },
    ],
  };
}
