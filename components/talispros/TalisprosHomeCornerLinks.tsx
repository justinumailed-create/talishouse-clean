/** Homepage left column mounts the TalisBOT launcher into this slot. */
export const HOME_TALISBOT_SLOT_ID = "home-talisbot-slot";
/** Homepage mountain hero, top right: the TalisBOT launcher slot (Arun, Dec 14). */
export const HOME_TALISBOT_TOP_RIGHT_SLOT_ID = "home-talisbot-top-right-slot";

/**
 * Homepage left column: TalisBOT launcher slot only. Markets live in the
 * navbar / market-page dropdown — nothing is stacked under the bot.
 */
export default function TalisprosHomeCornerLinks() {
  return (
    <div
      className="flex shrink-0 flex-col items-start pl-6 pr-4 font-sans lg:pb-3 lg:pt-1 lg:pointer-events-none lg:absolute lg:bottom-0 lg:left-0 [&>*]:pointer-events-auto"
      data-testid="home-corner-links"
    >
      <div
        id={HOME_TALISBOT_SLOT_ID}
        data-testid="home-talisbot-slot"
        className="h-[70px] w-[70px] shrink-0 max-lg:empty:hidden"
      />
    </div>
  );
}
