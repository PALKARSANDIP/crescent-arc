import { useTranslations } from "next-intl";
import { lotNumber, site } from "@/config/site";
import { imageInfo } from "@/lib/media";
import { Yard, type YardItem } from "./Yard";

export function YardSection() {
  const t = useTranslations("yard");
  const ts = useTranslations("stage");
  const items: YardItem[] = site.spaces.map((s, i) => ({
    ...s,
    ratio: imageInfo(s.image).width / imageInfo(s.image).height,
    stageLabel: ts(s.stage),
    lot: t("lot", { number: lotNumber(i) }),
    room: t(`spaces.${s.id}.room`),
    detail: t(`spaces.${s.id}.detail`),
    alt: t(`spaces.${s.id}.alt`),
  }));
  return <Yard heading={t("heading")} intro={t("intro")} items={items} />;
}
