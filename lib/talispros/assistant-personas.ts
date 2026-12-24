import { AISHA_HOMEPAGE_AGENT_ID } from "@/lib/talispros/aisha-mapsite-agent";

/**
 * Public voice assistants. Copy lives in the dictionaries so English and
 * German stay together. The homepage agent stays on Aisha.
 */

export const WEBSTER_GUIDE_AGENT_ID = "agent_0701m7kv74mnf12btd49nv64t3cg";
export const THORSTEN_GUIDE_AGENT_ID = "agent_6201m7kv77zrebbvf0zj11cnrwt0";

/** Large Webster panels: lighter grey background (Ralf, Dec 24). */
export const WEBSTER_PORTRAIT_LARGE = "/talisu/webster-banker-v4-light.jpg";
/** Small Webster photos, including homepage rounds and buttons (Ralf, Dec 24). */
export const WEBSTER_PORTRAIT_SMALL = "/talisu/webster-banker-v4-dark.jpg";
export const THORSTEN_PORTRAIT = "/talisu/thorsten-p-v4.jpg";

export type AssistantPersonaId = "aisha" | "webster" | "thorsten";

export type AssistantPersona = {
  id: AssistantPersonaId;
  agentId: string;
  /** Large portrait, used on left-side photo panels and share cards. */
  portraitSrc: string;
  /** Small portrait for rounds, book overlays, and button avatars. */
  portraitSrcSmall: string;
};

export const ASSISTANT_PERSONAS: Record<AssistantPersonaId, AssistantPersona> = {
  aisha: {
    id: "aisha",
    agentId: AISHA_HOMEPAGE_AGENT_ID,
    portraitSrc: "/images/mapsites/aisha-c.webp",
    portraitSrcSmall: "/images/mapsites/aisha-c.webp",
  },
  webster: {
    id: "webster",
    agentId: WEBSTER_GUIDE_AGENT_ID,
    portraitSrc: WEBSTER_PORTRAIT_LARGE,
    portraitSrcSmall: WEBSTER_PORTRAIT_SMALL,
  },
  thorsten: {
    id: "thorsten",
    agentId: THORSTEN_GUIDE_AGENT_ID,
    portraitSrc: THORSTEN_PORTRAIT,
    portraitSrcSmall: THORSTEN_PORTRAIT,
  },
};

export const DEFAULT_ASSISTANT_PERSONA = ASSISTANT_PERSONAS.aisha;
