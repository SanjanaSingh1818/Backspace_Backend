// Single source of truth for Backspace branches.
// Keep the ids in sync with the frontend copy at src/lib/locations.ts

export const DEFAULT_LOCATION_ID = "noida";

export const LOCATIONS = {
  noida: {
    id: "noida",
    name: "Noida",
    shortAddress: "B.K. Tower, Sector 63, Noida",
    address: "B.K. Tower, H-65, Sector-63, Noida, Uttar Pradesh 201301",
  },
  delhi: {
    id: "delhi",
    name: "Delhi",
    shortAddress: "Barakhamba Road, Connaught Place, New Delhi",
    address:
      "906 & 907, Akashdeep Building, 26A, Barakhamba Road, Connaught Place, New Delhi - 110001",
  },
};

export const LOCATION_IDS = Object.keys(LOCATIONS);

// Older records stored free text ("Noida", "Sector-63", "New Delhi") or nothing
// at all, so map anything we are given onto a known id instead of rejecting it.
export function normalizeLocation(value) {
  if (typeof value !== "string") return DEFAULT_LOCATION_ID;

  const name = value.trim().toLowerCase();
  if (!name) return DEFAULT_LOCATION_ID;
  if (LOCATION_IDS.includes(name)) return name;

  const delhiHints = [
    "delhi",
    "connaught",
    "barakhamba",
    "akashdeep",
    "cp",
    "110001",
  ];
  if (delhiHints.some((hint) => name.includes(hint))) return "delhi";

  return DEFAULT_LOCATION_ID;
}

export function isKnownLocation(value) {
  return typeof value === "string" && LOCATION_IDS.includes(value.trim().toLowerCase());
}
