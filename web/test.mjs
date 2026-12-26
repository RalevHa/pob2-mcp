// Run: node --test
import assert from 'node:assert/strict';
import test from 'node:test';
import zlib from 'node:zlib';
import { decode, dress, manaPerKill, readBuild, shades } from './items.mjs';

const dagger = 'Rarity: Rare\nTest Fang\nHoned Dagger\n--------\nQuality: +8% (augmented)\n--------\nSockets: S \n--------\nItem Level: 80\n--------\nAdds 9 to 9 Cold damage (rune)\n--------\n+2 to Level of all Attack Skills';
const worn = "Rarity: RARE\nMind Razor\nHoned Dagger\nSockets: S S\nRune: Astrid's Creativity\nRune: Soul Core\nImplicits: 0";
test('a pasted weapon gets the worn runes that fit, and 20% quality', () => {
  const { text, added } = dress(dagger, worn, 'Weapon 1');
  assert.deepEqual(added, ['Soul Core', 'quality 20%']);
  assert.match(text, /Item Level: 80\nSockets: S\nRune: Soul Core\nQuality: 20\n/);
  assert.doesNotMatch(text, /\(rune\)|Quality: \+8|Astrid/);
});
test('a corrupted weapon keeps its quality and gets no new socket', () => {
  const { text, added } = dress(dagger.replace('Sockets: S \n--------\n', '') + '\nCorrupted', worn, 'Weapon 1');
  assert.deepEqual(added, []);
  assert.match(text, /Quality: \+8%/);
});
test('an amulet gets the worn catalyst and anoint', () => {
  const { text, added } = dress('Rarity: Rare\nA\nLunar Amulet\nItem Level: 70\n+10 to Spirit', 'Rarity: RARE\nB\nLunar Amulet\nCatalyst: Neural\nCatalystQuality: 20\n{enchant}Allocates Honed Blade', 'Amulet');
  assert.deepEqual(added, ['Neural Catalyst', 'Allocates Honed Blade']);
  assert.match(text, /Catalyst: Neural\nCatalystQuality: 20/);
});
test('mana per kill adds flat and percent lines, with PoB ranges resolved', () => {
  assert.equal(manaPerKill(['{range:0.714286}Gain (28-35) Mana per enemy killed', '{range:1}Recover (1-2)% of maximum Mana on Kill', 'Recover 2% of maximum Mana on Kill'], 784), 65);
});
test('Shades: 3, plus passives, plus item lines', () => assert.equal(shades(['5207'], ['+1 to Shade Limit']), 5));
test('codes: a valid one decodes, anything else is refused', () => {
  const xml = '<PathOfBuilding2><Build level="94" ascendClassName="X"/></PathOfBuilding2>';
  assert.equal(decode(zlib.deflateSync(xml).toString('base64url')), xml);
  assert.equal(readBuild(xml).level, 94);
  assert.throws(() => decode('hello')); assert.throws(() => decode('https://pobb.in/abc'));
});
