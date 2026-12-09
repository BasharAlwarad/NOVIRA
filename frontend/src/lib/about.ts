// B1 About page (docs/product/App-Review.md B1/D5). The founder's own words
// go here. Every block stays hidden on the page until it is filled in, so a
// half-written About section can never go live.

// TODO(founder): your name as it should appear, e.g. 'Jane Doe'.
export const FOUNDER_NAME: string | null = null;

// TODO(founder): 3–5 short paragraphs (or fewer): who you are, why you
// started NOVIRA. Facts only: no numbers or claims that aren't true yet.
export const FOUNDER_BIO: readonly string[] = [];

// TODO(founder): a photo in frontend/public/about/, e.g. '/about/founder.jpg'
// (square, at least 400×400 px). null = no photo.
export const FOUNDER_PHOTO: string | null = null;

// TODO(founder): the contact address, e.g. 'hello@<domain>'. null = point
// people to Messages instead. Also shown in the footer.
export const CONTACT_EMAIL: string | null = null;

export const hasFounderText = (): boolean => FOUNDER_NAME !== null && FOUNDER_BIO.length > 0;
