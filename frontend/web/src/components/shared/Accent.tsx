// Headlines mark one phrase for the italic face with asterisks: "Room *by room.*"
export function Accent({ text }: { text: string }) {
  const parts = text.split("*");
  return <>{parts.map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))}</>;
}

/** The same words without the marks, for labels and alt text. */
export function plain(text: string): string {
  return text.replaceAll("*", "");
}
