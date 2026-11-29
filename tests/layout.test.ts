import test from 'node:test';
import assert from 'node:assert/strict';
import { boardLayout } from '../src/ui/layout.ts';

for (const [width, height] of [[296, 360], [336, 460], [388, 560], [456, 650]]) {
  test(`all seven pyramid rows and reserve fit in ${width} × ${height} game area`, () => {
    const layout = boardLayout(width, height);
    assert.equal(layout.positions.length, 28);
    assert.ok(layout.cardWidth > 30);
    assert.ok(Math.abs(layout.cardWidth / layout.cardHeight - 0.7168459) < 0.001);
    for (const point of layout.positions) {
      assert.ok(point.left >= -0.01);
      assert.ok(point.left + layout.cardWidth <= width + 0.01);
      assert.ok(point.top + layout.cardHeight <= layout.pyramidHeight + 0.01);
    }
    assert.ok(layout.pyramidHeight + layout.cardHeight + 72 <= height + 0.01);
  });
}
