/**
 * PoE2 campaign data (patch 1.0).
 *
 * Hand-maintained dataset for the leveling planner. 1.0 has six acts; the
 * Interludes were removed. Ascendancy points come from the Trials of Ascendancy
 * (Trial of the Sekhemas in Act 2, Trial of Chaos in Act 3), NOT a Labyrinth.
 *
 * `zoneLevel` is the area level of the act's final zone, not a character level.
 *
 * Sources (read 2026-12-23):
 *  - https://maxroll.gg/poe2/getting-started/path-of-exile-2-campaign-guide
 *  - https://gamertagmythras.com/blog/path-of-exile-2/path-of-exile-2-campaign-walkthrough
 *    (only source for the Act 5 and Act 6 bosses and for all zone levels)
 *  - https://ninthskygames.com/en/poe2/guides/poe2-1-0-patch-notes
 */

export interface PoE2Trial {
  /** Trial name, e.g. "Trial of the Sekhemas". */
  name: string;
  /** Ascendancy passive points granted on first completion. */
  ascendancyPoints: number;
  /** How the trial is accessed during this segment. */
  access: string;
  /** True if completing this trial first unlocks the Ascendancy class. */
  unlocksAscendancy?: boolean;
}

export interface PoE2CampaignSegment {
  /** Ordered position in the campaign (1-based). */
  order: number;
  /** Display name, e.g. "Act 2". */
  name: string;
  /** Final / capstone boss of the segment. */
  finalBoss: string;
  /** Area level of the final zone. */
  zoneLevel: number;
  /** Ascendancy trial available during this segment, if any. */
  trial?: PoE2Trial;
  /** Extra per-segment guidance. */
  notes?: string[];
}

export const POE2_CAMPAIGN: PoE2CampaignSegment[] = [
  {
    order: 1,
    name: "Act 1",
    finalBoss: "Count Geonor",
    zoneLevel: 15,
    notes: [
      "Earlier capstone: The King in the Mists (Freythorn) grants +30 Spirit — worth doing.",
      "Grab movement-speed boots as soon as you can — biggest early quality-of-life upgrade.",
    ],
  },
  {
    order: 2,
    name: "Act 2",
    finalBoss: "Jamanra, the Abomination",
    zoneLevel: 31,
    trial: {
      name: "Trial of the Sekhemas",
      ascendancyPoints: 2,
      access:
        "Defeat Balbala, the Traitor in Traitor's Passage for Balbala's Barya, then use it at the Relic Altar.",
      unlocksAscendancy: true,
    },
    notes: [
      "First Trial of the Sekhemas completion unlocks your Ascendancy class — do it as soon as you can survive the honour-based run.",
    ],
  },
  {
    order: 3,
    name: "Act 3",
    finalBoss: "Doryani, Royal Thaumaturge",
    zoneLevel: 45,
    trial: {
      name: "Trial of Chaos",
      ascendancyPoints: 2,
      access:
        "Defeat Xyclucian, the Chimera in the Chimeral Wetlands for the Chimeral Inscribed Ultimatum to enter the Temple of Chaos.",
    },
    notes: [
      "Second campaign ascendancy points — clears your in-campaign Ascendancy (4 of 8 total).",
    ],
  },
  {
    order: 4,
    name: "Act 4",
    finalBoss: "Tavakai, the Chieftain",
    zoneLevel: 53,
    notes: [
      "Other dangerous Act 4 fights: Yama the White and Benedictus, First Herald of Utopia.",
    ],
  },
  {
    order: 5,
    name: "Act 5",
    finalBoss: "Lumerius",
    zoneLevel: 60,
  },
  {
    order: 6,
    name: "Act 6",
    finalBoss: "The Beast",
    zoneLevel: 64,
    notes: ["Finishing here opens the endgame (Atlas / maps)."],
  },
];

/** Ascendancy passive points obtainable from the two in-campaign Trials. */
export const POE2_CAMPAIGN_ASCENDANCY_POINTS = POE2_CAMPAIGN.reduce(
  (n, s) => n + (s.trial?.ascendancyPoints ?? 0),
  0
);

/**
 * PoE2 gem-system guidance. PoE2 does NOT use gear-based links: each skill gem
 * carries its OWN support sockets that unlock as the skill gem's level rises,
 * and every support gem is unique across the whole build (a given support can
 * only be socketed into one skill at a time). Skill/support gems are cut from
 * uncut gems and set to a level — they do not gain XP from being socketed.
 */
export const POE2_GEM_NOTES: string[] = [
  "PoE2 has no gear-based gem links. Each **skill gem has its own support sockets** that open up as that skill gem gains levels (up to ~5 supports on a fully-leveled skill).",
  "Each **support gem is unique to your build** — the same support can only be slotted into one skill at a time, so spend your best supports on your main skill.",
  "Skill and support gems are **cut from uncut gems** (skill / support gems) and set to a level. They don't level from being socketed, so cut new ones / re-level as your attributes allow.",
  "Quest reward and vendor uncut gems are limited early — prioritise cutting your main skill and its top 2–3 supports first.",
];
