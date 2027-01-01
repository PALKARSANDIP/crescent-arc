import { useTranslations } from "next-intl";
import { site, type Stage } from "@/config/site";
import { ResponsiveImage } from "@/components/shared/ResponsiveImage";
import { StageChip } from "@/components/shared/StageChip";
import { Accent } from "@/components/shared/Accent";

const STAGES: { key: "render" | "site" | "built"; stage: Stage }[] = [
  { key: "render", stage: "render" },
  { key: "site", stage: "site" },
  { key: "built", stage: "built" },
];

// Three stages hung either side of the seam, alternating like matched slabs.
export function Process() {
  const t = useTranslations("process");
  const ts = useTranslations("stage");
  return (
    <section id="process" className="stone seam px-gutter py-section" data-tone="stone" aria-labelledby="process-title">
      <h2 id="process-title" className="t-display rise-words mb-16 md:mb-28 md:w-1/2 md:pe-[var(--spacing-gutter)]">
        <Accent text={t("heading")} />
      </h2>
      <ol className="flex flex-col gap-20 md:gap-32" role="list">
        {STAGES.map(({ key, stage }, i) => {
          const flip = i % 2 === 1;
          return (
            <li key={key} className="grid items-center gap-8 md:grid-cols-2 md:gap-[calc(var(--spacing-gutter)*2)]">
              <div className={`flex flex-col gap-5 ${flip ? "md:order-2" : ""}`}>
                <StageChip stage={stage} label={ts(stage)} />
                <h3 className="t-title">{t(`${key}.title`)}</h3>
                <p className="measure text-ink-soft">{t(`${key}.body`)}</p>
              </div>
              <div className={`rise aspect-[4/3] overflow-hidden bg-stone-shade ${flip ? "md:order-1" : ""}`}>
                <ResponsiveImage
                  name={site.process[key]}
                  alt={t(`${key}.alt`)}
                  sizes="(min-width: 48rem) 48vw, 92vw"
                  className="block h-full"
                  imgClassName="h-full w-full object-cover"
                />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
