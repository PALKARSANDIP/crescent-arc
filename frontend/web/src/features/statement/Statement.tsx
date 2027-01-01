import { useTranslations } from "next-intl";
import { Accent } from "@/components/shared/Accent";

export function Statement() {
  const t = useTranslations("statement");
  return (
    <section id="studio" className="stone seam px-gutter py-section" data-tone="stone" aria-labelledby="statement-title">
      <div className="grid gap-10 md:grid-cols-2 md:gap-[calc(var(--spacing-gutter)*2)]">
        <h2 id="statement-title" className="t-display rise-words max-w-[13ch]">
          <Accent text={t("heading")} />
        </h2>
        <p className="measure self-end text-ink-soft">{t("body")}</p>
      </div>
    </section>
  );
}
