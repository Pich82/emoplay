import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { getChallengesByEmotionId } from '../src/data/challenges.js';
import { getChallengeSelectionItems } from '../src/data/challengeSelection.js';
import { emotions } from '../src/data/emotions.js';
import { islandUnlockOrder, getNextUnlockIslandId } from '../src/data/islandProgression.js';
import { getMiniGameByEmotionId } from '../src/data/miniGames.js';
import { getStoryByEmotionId } from '../src/data/stories.js';
import { getStoryIllustration } from '../src/data/storyIllustrations.js';

const route = [
  'ternura', 'admiracion', 'alegria', 'calma', 'miedo', 'enfado',
  'tristeza', 'frustracion', 'verguenza', 'empatia', 'gratitud', 'confianza',
  'sorpresa', 'afectividad', 'asco', 'celos', 'culpa', 'amor',
];
assert.deepEqual(islandUnlockOrder, route);
assert.deepEqual(emotions.map(({ id }) => id).sort(), [...route].sort());
const player = { unlockedIslands: [], completedStories: [], completedMiniGameIds: [] };
let pages = 0;
const ids = [];
for (const [index, id] of route.entries()) {
  const status = () => getChallengeSelectionItems(player)[index].status;
  assert.equal(getNextUnlockIslandId(player.unlockedIslands), id);
  assert.equal(status().canReadStory, false);
  player.unlockedIslands.push(id);
  assert.equal(status().canReadStory, true);
  if (id === 'amor') {
    assert.equal(status().id, 'finale');
    player.completedStories.push(id);
    assert.equal(status().id, 'finale-completed');
    break;
  }
  const story = getStoryByEmotionId(id);
  assert.ok(story.pages.length, id);
  for (const page of story.pages) {
    const file = getStoryIllustration(id, page.id)?.imageSrc;
    assert.ok(page.text && file && existsSync('public' + file), id + ' ' + page.id);
    pages++;
  }
  player.completedStories.push(id);
  if (getMiniGameByEmotionId(id)) {
    assert.equal(status().canPlayMiniGame, true);
    assert.equal(status().canPlay, false);
    player.completedMiniGameIds.push(id);
  }
  assert.equal(status().canPlay, true);
  const challenges = getChallengesByEmotionId(id);
  assert.ok(challenges.length, id);
  ids.push(...challenges.map((challenge) => challenge.id));
}
assert.deepEqual(player.completedMiniGameIds, ['calma', 'empatia']);
assert.equal(pages, 102);
assert.equal(ids.length, 138);
assert.equal(new Set(ids).size, ids.length);
assert.equal(getNextUnlockIslandId(player.unlockedIslands), '');
console.log('18 islands, 102 illustrated pages, 138 challenges and 2 mini-game gates passed');
