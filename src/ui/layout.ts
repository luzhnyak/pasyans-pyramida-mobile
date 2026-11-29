// Bundled card art is 200 × 279 pixels. Size by both width and available height.
export function boardLayout(width: number, height: number) {
  const gap = 3;
  const aspect = 200 / 279;
  const cardWidth = Math.max(1, Math.min(64, (width - 6 * gap) / 7, ((height - 72) / 5.12) * aspect));
  const cardHeight = cardWidth / aspect;
  const rowStep = cardHeight * 0.52;
  const positions: { left: number; top: number }[] = [];
  for (let row = 0; row < 7; row++) {
    const rowWidth = (row + 1) * cardWidth + row * gap;
    for (let column = 0; column <= row; column++) {
      positions.push({ left: (width - rowWidth) / 2 + column * (cardWidth + gap), top: row * rowStep });
    }
  }
  return { cardWidth, cardHeight, positions, pyramidHeight: rowStep * 6 + cardHeight };
}
