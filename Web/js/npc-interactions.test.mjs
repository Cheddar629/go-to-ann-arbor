import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseDialogueLine, DEFAULT_DIALOGUE_LINES, findTalkTarget } from './npc-interactions.js';

const pedestrian = (x, z, overrides = {}) => ({ x, z, placed: true, ...overrides });
const EXPANDED_DIALOGUE_LINES = Object.freeze([
  'The river trail is a nice place to slow down.',
  'There are so many good places to grab a coffee.',
  'I always find a new route through downtown.',
  'The trees make this walk feel a little cooler.',
  'It’s nice to see people out enjoying the day.',
  'A little fresh air does wonders.',
  'The campus paths are lovely when they’re quiet.',
  'I could wander around town for hours.',
  'These neighborhoods have so much character.',
  'A walk is a good excuse to explore.',
  'There’s always another little park to find.',
  'Somewhere nearby smells like fresh coffee.'
]);

test('findTalkTarget returns null without a valid crowd or player position', () => {
  assert.equal(findTalkTarget(null, { x: 0, z: 0 }), null);
  assert.equal(findTalkTarget([], null), null);
  assert.equal(findTalkTarget([], { x: NaN, z: 0 }), null);
});

test('findTalkTarget picks the nearest eligible pedestrian', () => {
  const near = pedestrian(0, 1);
  const far = pedestrian(0, 2.5);
  const target = findTalkTarget([far, near], { x: 0, z: 0 });

  assert.equal(target.pedestrian, near);
  assert.equal(target.distance, 1);
});

test('findTalkTarget prefers a pedestrian in front while still allowing one behind', () => {
  const behind = pedestrian(0, -1);
  const ahead = pedestrian(0, 2);
  assert.equal(findTalkTarget([behind, ahead], { x: 0, z: 0, heading: 0 }).pedestrian, ahead);
  assert.equal(findTalkTarget([behind], { x: 0, z: 0, heading: 0 }).pedestrian, behind);
});

test('findTalkTarget breaks equal-distance ties by facing, then stable crowd order', () => {
  const behind = pedestrian(0, -2);
  const ahead = pedestrian(0, 2);
  assert.equal(findTalkTarget([behind, ahead], { x: 0, z: 0, heading: 0 }).pedestrian, ahead);

  const firstSide = pedestrian(-2, 0);
  const secondSide = pedestrian(2, 0);
  assert.equal(findTalkTarget([firstSide, secondSide], { x: 0, z: 0, heading: 0 }).pedestrian, firstSide);
});

test('findTalkTarget ignores inactive, seated, crossing, ragdolled, or already-conversing pedestrians', () => {
  const unavailable = [
    pedestrian(0, 0.2, { placed: false }),
    pedestrian(0, 0.3, { seat: {} }),
    pedestrian(0, 0.4, { node: {} }),
    pedestrian(0, 0.5, { ragdoll: true }),
    pedestrian(0, 0.6, { conversation: {} })
  ];
  const available = pedestrian(0, 1);
  assert.equal(findTalkTarget([...unavailable, available], { x: 0, z: 0 }).pedestrian, available);
});

test('findTalkTarget enforces its distance limit', () => {
  assert.equal(findTalkTarget([pedestrian(0, 3.1)], { x: 0, z: 0 }, { maxDistance: 3 }), null);
  assert.equal(findTalkTarget([pedestrian(0, 3)], { x: 0, z: 0 }, { maxDistance: 3 }).distance, 3);
});

test('chooseDialogueLine selects predictably and avoids the previous line', () => {
  const lines = ['first', 'second', 'third'];
  assert.equal(chooseDialogueLine(lines, null, () => 0), 'first');
  assert.equal(chooseDialogueLine(lines, 'first', () => 0), 'second');
  assert.equal(chooseDialogueLine(lines, 'third', () => 0.99), 'second');
  assert.ok(DEFAULT_DIALOGUE_LINES.includes(chooseDialogueLine(undefined, null, () => 0.5)));
});

test('chooseDialogueLine handles empty pools and a one-line pool', () => {
  assert.equal(chooseDialogueLine([]), null);
  assert.equal(chooseDialogueLine([' ', null]), null);
  assert.equal(chooseDialogueLine(['only line'], 'only line', () => 0.8), 'only line');
});

test('default dialogue pool contains distinct lines and avoids an immediate repeat', () => {
  assert.ok(DEFAULT_DIALOGUE_LINES.length > 6);
  assert.equal(new Set(DEFAULT_DIALOGUE_LINES).size, DEFAULT_DIALOGUE_LINES.length);
  assert.ok(DEFAULT_DIALOGUE_LINES.every((line) => typeof line === 'string' && line.trim()));

  for (const previousLine of DEFAULT_DIALOGUE_LINES) {
    const selected = chooseDialogueLine(undefined, previousLine, () => 0);
    assert.notEqual(selected, previousLine);
    assert.ok(DEFAULT_DIALOGUE_LINES.includes(selected));
  }
});

test('each newly added dialogue suggestion is present and deterministically selectable', () => {
  for (const line of EXPANDED_DIALOGUE_LINES) {
    const index = DEFAULT_DIALOGUE_LINES.indexOf(line);
    assert.notEqual(index, -1, `missing dialogue suggestion: ${line}`);
    const sample = (index + 0.5) / DEFAULT_DIALOGUE_LINES.length;
    assert.equal(chooseDialogueLine(undefined, null, () => sample), line);
  }
});
