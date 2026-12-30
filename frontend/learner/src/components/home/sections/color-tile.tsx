const TILES = [
  { background: "var(--h-accent)", color: "var(--h-night)" },
  { background: "var(--h-night)", color: "var(--h-on-ink)" },
  { background: "var(--h-pink)", color: "var(--h-night)" },
  { background: "var(--h-blue)", color: "var(--h-on-ink)" },
  { background: "var(--h-lime)", color: "var(--h-night)" },
];

export function tileStyle(index: number) {
  return TILES[index % TILES.length];
}
