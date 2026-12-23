// Fill these in before launch. Anything left empty is simply not shown on the site.
export const site = {
  name: 'VANTÉRA',
  tagline: 'IMMERSIVE LIVING EXPERIENCES.',
  email: '',                       // e.g. 'studio@yourdomain.com': the enquiry form opens a message to this address
  phone: '',
  endpoint: '',                    // e.g. 'https://formspree.io/f/xxxx' or '/api/brief': the form then sends straight there (see src/scripts/send.js)
  social: [
    { name: 'Instagram', href: '' },
    { name: 'LinkedIn', href: '' },
    { name: 'Behance', href: '' },
    { name: 'YouTube', href: '' },
  ].filter((s) => s.href),
};
