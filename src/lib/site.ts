// Site-wide settings used by more than one component, kept in one place.
// - The Fitco booking (schedule) link
// - The Fitco packages link
// Bookings and payments happen on Fitco, not on this site.
// Every link to Fitco must open in a NEW browser tab, never on this page:
// target="_blank" rel="noopener noreferrer". (rel stops the Fitco tab from
// controlling the Flux tab.) Button does this automatically; plain links
// (like the Footer's) need it added.

export const fitcoScheduleUrl = "https://flux.fitcolatam.com/classes";
export const fitcoPackagesUrl = "https://flux.fitcolatam.com/plans";

// Fitco's public class search, read on the server by src/lib/fitco.ts for this
// week's coaches (FLU-146). Unofficial and undocumented: it can change or stop
// without warning, so the schedule page must work without it.
export const fitcoApiUrl = "https://api.fitcoapp.net";
// Flux's studio number in Fitco.
export const fitcoEstablishmentId = 2841;

// The studio's WhatsApp chat, from its phone number (in Sanity, Studio
// details): "+52 954 127 3792" → https://wa.me/529541273792 (wa.me wants
// digits only, no "+"). The one place this link is built: About's WhatsApp
// button and Fluxbot's [whatsapp] link (FLU-115) both use it.
export function whatsappUrlFor(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}

// The website's own address, with no slash at the end. Search engines need full
// links (https://...), not just /en. The sitemap, robots.txt, canonical links
// and Open Graph all read it, so it must be the real domain: fluxstudio.fit
// without www redirects here.
export const siteUrl = "https://www.fluxstudio.fit";

// The studio's details that almost never change, from its Google Maps listing
// (checked 2026-12-03). About, the Footer and the search-engine data
// (src/lib/seo.ts) all read them from here. The phone, address and opening
// hours are in Sanity instead (Studio details), so the owner can change them.
export const studio = {
  name: "Flux Fitness Studio",
  // The studio's name before the rebrand (late 2025). People still search for it.
  formerName: "Cleta",
  // The country, as search engines write it (the rest of the address is in
  // Sanity).
  country: "MX",
  // Where the pin is on the map.
  geo: { latitude: 15.8365225, longitude: -97.0393847 },
  googleMapsUrl: "https://maps.google.com/?cid=17879117108234097595",
  instagramUrl: "https://www.instagram.com/fluxstudio.mx/",
};
