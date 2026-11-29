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
