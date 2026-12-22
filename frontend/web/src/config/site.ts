// All business data for the site lives here: studio details, contact, and which
// media appears where. Copy lives in src/i18n/messages; sizes in src/generated/media.json.

export type Stage = "render" | "site" | "built";

export type Space = {
  /** key under yard.spaces in the messages file */
  id: string;
  /** clean media name from media/manifest.json */
  image: string;
  stage: Stage;
};

export const site = {
  name: "Crescent Arc",
  /** Concept project: the footer says so, and the form sends nothing. */
  concept: true,
  url: "https://crescent-arc.example",
  contact: {
    /** Digits only with country code, e.g. "919800000000". Empty: nothing is sent. */
    whatsapp: "",
    email: "",
  },
  /** the room the slab opens on */
  opening: { image: "bedroom-render" },
  spaces: [
    { id: "kids", image: "kids-render", stage: "render" },
    { id: "bath", image: "bath-built", stage: "built" },
    { id: "kitchen", image: "kitchen-render", stage: "render" },
    { id: "living", image: "living-built", stage: "built" },
    { id: "lounge", image: "lounge-render", stage: "render" },
  ] satisfies Space[],
  process: { render: "kitchen-render", site: "wall-site", built: "balcony-built" },
  workspaces: { meeting: "office-meeting-built", glass: "office-glass-built" },
  close: { arch: "balcony-built" },
} as const;

/** Lot numbers: the opening is lot 01, the yard continues from 02. */
export function lotNumber(index: number): string {
  return String(index + 2).padStart(2, "0");
}
