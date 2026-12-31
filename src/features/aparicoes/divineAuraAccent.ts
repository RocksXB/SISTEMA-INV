import { isNpcAccent, type NpcAccent } from "../../config/npcAccents";
import { isAnimatedNpcStatus, type NpcStatus } from "./npcStatus";

/** Use the existing visual status and saved accent, without changing databases. */
export function npcAuraAccent(status: NpcStatus | undefined, accent: unknown): NpcAccent | undefined {
  if (!isAnimatedNpcStatus(status)) return undefined;
  return isNpcAccent(accent) ? accent : "cyan";
}
