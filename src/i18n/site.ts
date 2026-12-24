/**
 * LayerLoop: what the product page's script writes, in English and Hebrew.
 *
 * The page's fixed text lives in index.html and page-he.ts. The script adds the main download
 * button and its note for this computer, and the self-solving cube's captions, which the game's
 * start screen shares. The cube's steps and stage names come from src/content/tour.json, in the
 * page's language. Kept apart from the game's messages, so the product page carries none of them.
 */

import type { Lang } from "./lang";

export interface SiteMessages {
  mac: { label: string; note: string };
  windows: { label: string; note: string };
  tour: {
    label: string;
    scramble: string;
    scrambleText: string;
    solved: string;
    solvedText(moves: number): string;
  };
}

export const SITE: Record<Lang, SiteMessages> = {
  en: {
    mac: {
      label: "Download for Mac",
      note: "For Apple silicon. Intel Macs and Windows are in the download section.",
    },
    windows: {
      label: "Download for Windows",
      note: "Windows 10 or 11, 64-bit. The Mac version is in the download section.",
    },
    tour: {
      label: "A cube that scrambles and then solves itself, stage by stage",
      scramble: "Scramble",
      scrambleText:
        "Twenty random turns. Now the coach solves it the way you'll learn to.",
      solved: "Solved",
      solvedText: (moves) => `${moves} moves, one stage at a time.`,
    },
  },
  he: {
    mac: {
      label: "להורדה ל־Mac",
      note: "ל־Apple silicon. גרסאות ל־Mac עם Intel ול־Windows נמצאות באזור ההורדות.",
    },
    windows: {
      label: "להורדה ל־Windows",
      note: "Windows 10 או 11, 64 סיביות. הגרסה ל־Mac נמצאת באזור ההורדות.",
    },
    tour: {
      label: "קובייה שמתערבבת ואז פותרת את עצמה, שלב אחרי שלב",
      scramble: "ערבוב",
      scrambleText: "עשרים סיבובים אקראיים. עכשיו המאמן פותר אותה בדרך שתלמדו.",
      solved: "נפתרה",
      solvedText: (moves) => `${moves} מהלכים, שלב אחרי שלב.`,
    },
  },
};
