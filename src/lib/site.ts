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

// The website's own address, with no slash at the end. Search engines need full
// links (https://...), not just /en. Change this one line when the real domain
// is connected at launch.
export const siteUrl = "https://flux-studio-chi-eight.vercel.app";

// The studio's details, from its Google Maps listing (checked 2026-12-03).
// About, the Footer and the search-engine data (src/lib/seo.ts) all read them
// from here, so they always match. Google trusts a business more when its name,
// address and phone are the same everywhere, Maps included.
export const studio = {
  name: "Flux Fitness Studio",
  // The studio's name before the rebrand (late 2025). People still search for it.
  formerName: "Cleta",
  // Phone and WhatsApp, written the international way (+52 is Mexico).
  phone: "+52 954 127 3792",
  address: {
    street: "Justo Salvador Maldonado Salvador 186, La Punta",
    city: "Puerto Escondido",
    region: "Oaxaca",
    postalCode: "70934",
    country: "MX",
  },
  // Where the pin is on the map.
  geo: { latitude: 15.8365225, longitude: -97.0393847 },
  googleMapsUrl: "https://maps.google.com/?cid=17879117108234097595",
  instagramUrl: "https://www.instagram.com/fluxstudio.mx/",
  // 24-hour times, the format search engines read. From the owner (12-04;
  // weekends close at 12:30 since 12-07):
  // Google Maps still shows the old hours until she updates it. Also in the
  // dictionaries (about.hoursLines); FLU-70 moves both into Sanity.
  hours: [
    {
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "06:30",
      closes: "11:30",
    },
    { days: ["Saturday"], opens: "08:30", closes: "12:30" },
    { days: ["Sunday"], opens: "08:30", closes: "12:30" },
  ],
};
