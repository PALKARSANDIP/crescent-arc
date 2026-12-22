import { useTranslations } from "next-intl";

export function Footer() {
  const t = useTranslations("footer");
  return (
    <footer className="bg-slab-deep px-gutter py-12 text-vein" data-tone="slab">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="flex max-w-[60ch] flex-col gap-2">
          <p className="wordmark text-stone">Crescent Arc</p>
          <p>{t("concept")}</p>
          <p className="text-vein-soft">{t("media")}</p>
        </div>
        <a href="#villa" className="link-quiet self-start md:self-auto">
          {t("top")}
        </a>
      </div>
    </footer>
  );
}
