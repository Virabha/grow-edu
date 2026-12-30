const TILES = [
  { background: "#ffd23f", color: "#0b1220" },
  { background: "#0b1220", color: "#ffffff" },
  { background: "#ffb8e0", color: "#0b1220" },
  { background: "#1d4ed8", color: "#ffffff" },
  { background: "#c6f135", color: "#0b1220" },
];

export function tileStyle(index: number) {
  return TILES[index % TILES.length];
}
