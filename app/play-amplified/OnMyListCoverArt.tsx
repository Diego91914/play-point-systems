import Image from "next/image";

export function OnMyListCoverArt() {
  return (
    <div data-game-cover="on-my-list" className="relative h-full min-h-full bg-[#100b21]">
      <Image
        src="/images/play-amplified/on-my-list-cover.webp"
        alt=""
        fill
        sizes="(min-width: 640px) 240px, 45vw"
        className="object-contain"
      />
    </div>
  );
}
