import { createContext, useContext } from "react";
import type { SiteContent } from "@/content/store";

export interface Draft {
  content: SiteContent;
  /** Changes the draft. It is saved by itself a moment later. */
  change: (edit: (content: SiteContent) => SiteContent) => void;
  state: "saved" | "saving" | "failed";
  savedAt: Date | null;
  /** Whether the draft differs from what the live site shows. */
  differs: boolean;
  /** Drops every change and goes back to what the live site shows. */
  discard: () => Promise<void>;
  /** Sends the draft to the live site. Absent where nothing can be published (the demo). */
  publish?: (by: string) => Promise<void>;
}

export const DraftContext = createContext<Draft | null>(null);

export function useDraft() {
  const draft = useContext(DraftContext);
  if (!draft) throw new Error("useDraft is used outside DraftProvider");
  return draft;
}
