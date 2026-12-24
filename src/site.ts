// Everything that identifies the site and its author lives here.
export const SITE = 'https://www.varunsrinivasan.com';
export const SITE_NAME = 'Varun Srinivasan';
export const THEME = '#f6f5f2'; // page background, also used by browser toolbars and share images
export const INK = '#2e2d2a';

export const AUTHOR = {
  name: 'Varun Srinivasan',
  url: `${SITE}/`,
  image: `${SITE}/assets/layout/varun.png`,
  // Profiles that confirm who the author is. Search engines and agents use these to tie the essays to one person.
  sameAs: ['https://x.com/varunsrin', 'https://github.com/varunsrin'],
  worksFor: { name: 'Farcaster', url: 'https://www.farcaster.xyz/' },
  knowsAbout: ['Distributed systems', 'Cryptography', 'Blockchains', 'Signal processing', 'Decentralized social networks', 'Startups'],
};

// Shown in search results and link previews for the home page. Not visible on the page.
export const SITE_DESCRIPTION =
  "Varun Srinivasan is building Farcaster, a decentralized social network. Essays on distributed systems, cryptography, crypto, security and startups.";

// Feed entries published before the move keep the IDs the old site gave them, so feed readers don't show them as new.
export const LEGACY_FEED_ID_BEFORE = '2026-12-22';

export const NAV = [
  { href: '/', label: 'Home' },
  { href: '/readings', label: 'Readings' },
  { href: '/bookshelf', label: 'Bookshelf' },
];
