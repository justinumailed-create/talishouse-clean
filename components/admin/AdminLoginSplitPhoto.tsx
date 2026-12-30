import Image from "next/image";

export const ADMIN_LOGIN_BALLOON_SRC = "/admin-login/tsplits-balloons-portrait.jpg";

/**
 * Admin login left panel. Portrait 3:4 balloon photo, shown in full with
 * object-contain so all four balloons and baskets stay visible. Spare space
 * uses the photo's sky blue.
 */
export default function AdminLoginSplitPhoto({ alt }: { alt: string }) {
  return (
    <div
      className="relative aspect-[3/4] w-full overflow-hidden bg-[#609fe7] lg:sticky lg:top-[68px] lg:aspect-auto lg:h-[calc(100dvh-68px)]"
      data-testid="admin-login-photo"
    >
      <Image
        src={ADMIN_LOGIN_BALLOON_SRC}
        alt={alt}
        fill
        priority
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="object-contain object-center"
      />
    </div>
  );
}
