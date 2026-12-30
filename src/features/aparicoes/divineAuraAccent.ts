import { isNpcAccent, type NpcAccent } from "../../config/npcAccents";
import type { NpcStatus } from "./npcStatus";

/** Use the existing visual status and the saved accent, without changing databases. */
export function divineAuraAccent(status: NpcStatus | undefined, accent: unknown): NpcAccent | undefined {
  if (status !== "divindade") return undefined;
  return isNpcAccent(accent) ? accent : "cyan";
}
