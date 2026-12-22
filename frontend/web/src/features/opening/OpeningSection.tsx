import { useTranslations } from "next-intl";
import { Opening, type OpeningCopy } from "./Opening";

const KEYS = ["name", "line", "begin", "hint", "lot", "caption", "alt"] as const;

export function OpeningSection() {
  const t = useTranslations("opening");
  const ts = useTranslations("stage");
  const copy = Object.fromEntries(KEYS.map((k) => [k, t(k)])) as OpeningCopy;
  return <Opening copy={copy} stage={ts("render")} />;
}
