import { useTranslations } from "next-intl";
import { CHAPTERS, STILLS, VILLA, type ChapterId } from "@/config/villa";
import { plain } from "@/components/shared/Accent";
import { VillaTour, type TourCopy } from "./VillaTour";
import { DayNight, type DayNightCopy, type RoomCard } from "./DayNight";
import { WalkThrough, type WalkCopy, type WalkRoom } from "./WalkThrough";

// Server side: the villa's copy is read here and handed to the client parts as props.
export function VillaSections() {
  const t = useTranslations("villa");
  const render = useTranslations("stage")("render");
  const pick = <K extends string>(prefix: string, keys: readonly K[]) =>
    Object.fromEntries(keys.map((k) => [k, t(`${prefix}${k}` as never)])) as Record<K, string>;

  const tour = {
    ...pick("", ["mark", "title", "line", "hint", "skip", "listHeading", "begin", "altLive"] as const),
    render,
    shots: Object.fromEntries(CHAPTERS.map((id) => [id, pick(`shots.${id}.`, ["lot", "room", "detail", "alt"] as const)])),
  } as TourCopy;
  // a picture of a still room, so its words describe the still, not the film
  const words = (id: ChapterId) => {
    const w = pick(`shots.${id}.`, ["lot", "room", "detail", "alt"] as const);
    return { ...w, room: plain(w.room) };
  };
  const rooms: RoomCard[] = VILLA.hotspots.map(({ id, at }) => {
    const shot = STILLS.find((s) => s.chapters[0] === id)!;
    return { id, at, ...words(id), image: shot.still };
  });
  const dayNight: DayNightCopy = {
    ...pick("dayNight.", ["lot", "heading", "line", "label", "hint", "day", "sunset", "night", "altDay", "altSunset", "altNight", "pins", "close"] as const),
    render,
    rooms,
  };
  // the walk-through: every room of the tour, then out to the pool
  const walkRooms: WalkRoom[] = STILLS.map(({ chapters: [id], still }) => ({ id, image: still, ...words(id) }));
  const walk: WalkCopy = { ...pick("walk.", ["lot", "heading", "line", "hint", "prev", "next", "roomsLabel"] as const), render, rooms: walkRooms };

  return (
    <>
      <VillaTour copy={tour} />
      <DayNight copy={dayNight} />
      <WalkThrough copy={walk} />
    </>
  );
}
