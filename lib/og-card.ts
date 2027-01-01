// The site's share image (app/opengraph-image.tsx), for pages that set their own
// `openGraph`: Next replaces the layout's object whole, so a page that gives
// only a title and description loses the image and its links share as bare text.
export const SITE_CARD = [{
  url: 'https://mtdbuddy.com/opengraph-image',
  width: 1200,
  height: 630,
  alt: 'MTD Buddy: Making Tax Digital software for UK sole traders and landlords',
}];
