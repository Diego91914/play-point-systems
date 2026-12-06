import Image from "next/image";

export function OnMyListCoverArt({ tile = true }: { tile?: boolean }) {
  return (
    <div data-game-cover="on-my-list" className="relative h-full min-h-full overflow-hidden bg-[#100b21]">
      <Image
        src="/images/play-amplified/on-my-list-cover.webp"
        alt=""
        fill
        sizes="(min-width: 640px) 240px, 45vw"
        // Trim the portrait margins while keeping both labels inside the square.
        className={tile ? "scale-y-110 object-fill" : "object-contain"}
      />
    </div>
  );
}
