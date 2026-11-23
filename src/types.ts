export type Locale = "ro" | "en";

export interface Text {
  ro: string;
  en: string;
}

export type GameStyle = "board" | "noir";

export interface GameMeta {
  slug: string;
  title: Text;
  blurb: Text;
  minutes: number;
  style: GameStyle;
  /** Package version in which the game first shipped. */
  since: string;
}
