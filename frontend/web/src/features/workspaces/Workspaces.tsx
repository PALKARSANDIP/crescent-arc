import { useTranslations } from "next-intl";
import { site } from "@/config/site";
import { ResponsiveImage } from "@/components/shared/ResponsiveImage";
import { StageChip } from "@/components/shared/StageChip";
import { Accent } from "@/components/shared/Accent";

export function Workspaces() {
  const t = useTranslations("workspaces");
  const ts = useTranslations("stage");
  return (
    <section className="bg-stone-shade px-gutter py-section text-ink" data-tone="stone" aria-labelledby="workspaces-title">
      <div className="grid gap-12 md:grid-cols-12 md:gap-6">
        <div className="flex flex-col gap-6 md:col-span-4 md:pt-10">
          <StageChip stage="built" label={ts("built")} />
          <h2 id="workspaces-title" className="t-display rise-words">
            <Accent text={t("heading")} />
          </h2>
          <p className="text-ink-soft">{t("body")}</p>
        </div>
        <div className="grid grid-cols-6 items-end gap-4 md:col-span-8 md:gap-6">
          <div className="rise col-span-6 aspect-[4/3] overflow-hidden md:col-span-4">
            <ResponsiveImage name={site.workspaces.meeting} alt={t("meetingAlt")} sizes="(min-width: 48rem) 42vw, 92vw" className="block h-full" imgClassName="h-full w-full object-cover" />
          </div>
          <div className="rise col-span-6 aspect-[3/4] overflow-hidden md:col-span-2 md:-mb-16">
            <ResponsiveImage name={site.workspaces.glass} alt={t("glassAlt")} sizes="(min-width: 48rem) 20vw, 92vw" className="block h-full" imgClassName="h-full w-full object-cover" />
          </div>
        </div>
      </div>
    </section>
  );
}
