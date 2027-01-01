import { useTranslations } from "next-intl";
import { site } from "@/config/site";
import { isEnabled } from "@/config/flags";
import { ResponsiveImage } from "@/components/shared/ResponsiveImage";
import { EnquiryForm, type FormCopy } from "./EnquiryForm";
import { Accent } from "@/components/shared/Accent";

// The close: the page's one arch, a doorway cut into the slab, and the enquiry.
export function Close() {
  const t = useTranslations("close");
  return (
    <section id="begin" className="slab seam px-gutter py-section" data-tone="slab" aria-labelledby="begin-title">
      <div className="grid items-end gap-14 md:grid-cols-2 md:gap-[calc(var(--spacing-gutter)*2)]">
        <div className="arch rise mx-auto aspect-[3/4] w-full max-w-[26rem] shadow-[0_2rem_5rem_-2rem_rgb(0_0_0/0.6)] md:mx-0 md:justify-self-end">
          <ResponsiveImage
            name={site.close.arch}
            alt={t("archAlt")}
            sizes="(min-width: 48rem) 26rem, 88vw"
            className="block h-full"
            imgClassName="h-full w-full object-cover"
          />
        </div>
        <div className="flex flex-col gap-8">
          <h2 id="begin-title" className="t-display rise-words">
            <Accent text={t("heading")} />
          </h2>
          <p className="text-vein">{t("body")}</p>
          {isEnabled("enquiryForm") ? <EnquiryForm copy={t.raw("form") as FormCopy} /> : null}
        </div>
      </div>
    </section>
  );
}
