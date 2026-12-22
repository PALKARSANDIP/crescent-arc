// Feature flags. Static for now; when the backend arrives, the same names are
// evaluated per organisation by the feature-flags module.
export const flags = {
  /** Scroll-driven opening: the slab halves swing open on a room. Off = the slab stays closed. */
  cinematicOpening: true,
  /** Villa tour on one pinned canvas, and the walk to the pool. Off = still pictures. */
  villaTour: true,
  /** Horizontal pinned yard on wide screens. Off = native horizontal scroll. */
  pinnedYard: true,
  /** Enquiry form in the closing section. */
  enquiryForm: true,
} as const;

export type FlagName = keyof typeof flags;

export function isEnabled(name: FlagName): boolean {
  return flags[name];
}

export function useFeatureFlag(name: FlagName): { enabled: boolean } {
  return { enabled: isEnabled(name) };
}
