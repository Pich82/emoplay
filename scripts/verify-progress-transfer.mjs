import assert from 'node:assert/strict';
import { defaultAvatarConfig } from '../src/data/avatar.js';
import {
  loveCareScenario,
  loveCommitmentCatalog,
  loveScenarioCatalog,
  loveToolCatalog,
} from '../src/data/loveFinale.js';
import { initialPlayerState } from '../src/data/player.js';
import {
  buildProgressBackup,
  parseProgressBackupText,
  progressStorageKeys,
  progressTransferVersion,
  purgeRetiredEntries,
  saveLocalProgressBackup,
  writeProgressBackupToStorage,
} from '../src/data/progressTransfer.js';

function createLocalStorage() {
  const store = new Map();

  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    key(index) {
      return [...store.keys()][index] || null;
    },
    clear() {
      store.clear();
    },
    get length() {
      return store.size;
    },
  };
}

global.window = {
  localStorage: createLocalStorage(),
};

const player = {
  ...initialPlayerState,
  hasStarted: true,
  studentName: 'Oscar',
  className: '4A',
  points: 225,
  completedStories: ['ternura', 'admiracion', 'alegria', 'calma'],
  completedChallengeIds: ['ternura'],
  completedMiniGameIds: ['calma'],
  unlockedIslands: ['ternura', 'admiracion', 'alegria', 'calma', 'miedo'],
  loveFinale: {
    version: 1,
    started: true,
    completed: true,
    completedAt: '2026-07-29T12:00:00.000Z',
    chapterId: 'refuge',
    scenarioChoices: Object.fromEntries(
      loveScenarioCatalog.map((scenario) => [scenario.id, scenario.choices[0].id]),
    ),
    selectedToolIds: loveToolCatalog.slice(0, 3).map((tool) => tool.id),
    careChoiceId: loveCareScenario.choices[0].id,
    messageStarterId: '',
    futureMessage: 'Puedo pedir ayuda y cuidar mis limites.',
    careCommitmentId: loveCommitmentCatalog[0].id,
  },
};

const retiredKey = 'emoplay:diaryEntries';
const retiredEntries = [{ note: 'test-omitted-value' }];
window.localStorage.setItem(retiredKey, JSON.stringify(retiredEntries));
window.localStorage.setItem('informe_calma_123', JSON.stringify({ id: 'informe_calma_123', emotionId: 'calma' }));

const backup = buildProgressBackup(player, defaultAvatarConfig);
assert.equal(backup.app, 'emoplay');
assert.equal(backup.type, 'progress-backup');
assert.equal(backup.version, 2);
assert.equal(progressTransferVersion, 2);
assert.equal(backup.data.player.points, 225);
assert.equal(backup.data.player.scoredChallengeIds.length > 0, true);
assert.equal('diaryEntries' in backup.data, false);
assert.equal(JSON.stringify(backup).includes('test-omitted-value'), false);
assert.equal(backup.data.challengeReports.length, 1);

const parsed = parseProgressBackupText(JSON.stringify(backup));
assert.equal(parsed.ok, true);
assert.equal(parsed.summary.studentName, 'Oscar');
assert.equal('diaryEntries' in parsed.summary, false);
assert.equal(parsed.summary.loveFinaleCompleted, true);
assert.equal(parsed.summary.includesPrivateLoveMessage, true);
assert.equal(parsed.backup.data.player.loveFinale.futureMessage, player.loveFinale.futureMessage);
assert.deepEqual(
  parsed.backup.data.player.scoredChallengeIds,
  backup.data.player.scoredChallengeIds,
);

assert.equal(parseProgressBackupText('{broken').ok, false);
assert.equal(
  parseProgressBackupText(JSON.stringify({ app: 'otra', type: 'progress-backup', version: 1 })).ok,
  false,
);
assert.equal(
  parseProgressBackupText(
    JSON.stringify({ app: 'emoplay', type: 'progress-backup', version: 3, data: {} }),
  ).ok,
  false,
);

const versionOneBackup = structuredClone(backup);
versionOneBackup.version = 1;
delete versionOneBackup.data.player.scoredChallengeIds;
const parsedVersionOne = parseProgressBackupText(JSON.stringify(versionOneBackup));
assert.equal(parsedVersionOne.ok, true);
assert.equal(parsedVersionOne.backup.version, 2);
assert.equal(parsedVersionOne.backup.data.player.scoredChallengeIds.length > 0, true);

window.localStorage.setItem('cuento_empatia_completado', 'true');
window.localStorage.setItem('reto_empatia_completado', 'true');
window.localStorage.setItem('minijuego_empatia_completado', 'true');
window.localStorage.setItem('informe_viejo_999', JSON.stringify({ id: 'informe_viejo_999' }));

saveLocalProgressBackup(backup);
const restored = writeProgressBackupToStorage(parsed.backup);

assert.equal(window.localStorage.getItem(progressStorageKeys.lastImportBackup) !== null, true);
assert.equal(JSON.parse(window.localStorage.getItem(progressStorageKeys.player)).studentName, 'Oscar');
assert.equal(JSON.parse(window.localStorage.getItem(progressStorageKeys.avatarConfig)).seed, defaultAvatarConfig.seed);
assert.equal(window.localStorage.getItem(retiredKey), null);
assert.equal(window.localStorage.getItem('cuento_calma_completado'), 'true');
assert.equal(window.localStorage.getItem('cuento_empatia_completado'), null);
assert.equal(window.localStorage.getItem('reto_empatia_completado'), null);
assert.equal(window.localStorage.getItem('minijuego_empatia_completado'), null);
assert.equal(window.localStorage.getItem('informe_viejo_999'), null);
assert.equal(window.localStorage.getItem('informe_calma_123') !== null, true);
assert.equal(restored.player.points, 225);
assert.deepEqual(restored.player.scoredChallengeIds, backup.data.player.scoredChallengeIds);
assert.equal(restored.player.loveFinale.completed, true);
assert.equal(restored.player.loveFinale.chapterId, 'refuge');
assert.equal(restored.player.loveFinale.futureMessage, player.loveFinale.futureMessage);

const corruptFinaleBackup = structuredClone(backup);
corruptFinaleBackup.data.player.loveFinale = {
  chapterId: 'outside',
  scenarioChoices: { space: 'invalid' },
  selectedToolIds: ['invalid'],
  careChoiceId: 'invalid',
  futureMessage: 'x'.repeat(500),
  careCommitmentId: 'invalid',
};
const parsedCorruptFinale = parseProgressBackupText(JSON.stringify(corruptFinaleBackup));
assert.equal(parsedCorruptFinale.ok, true);
assert.equal(parsedCorruptFinale.backup.data.player.loveFinale.chapterId, 'arrival');
assert.deepEqual(parsedCorruptFinale.backup.data.player.loveFinale.scenarioChoices, {});
assert.deepEqual(parsedCorruptFinale.backup.data.player.loveFinale.selectedToolIds, []);
assert.equal(parsedCorruptFinale.backup.data.player.loveFinale.futureMessage.length, 280);

// The previous installation can contain a live key AND a pre-import snapshot.
const oldBackup = structuredClone(backup);
oldBackup.data.diaryEntries = retiredEntries;
const storage = window.localStorage;
const recoveryKey = progressStorageKeys.lastImportBackup;
const activeBefore = storage.getItem(progressStorageKeys.player);
storage.setItem(retiredKey, JSON.stringify(retiredEntries));
storage.setItem(recoveryKey, JSON.stringify(oldBackup));
storage.setItem('other-app', 'untouched');
for (let run = 0; run < 2; run += 1) {
  assert.equal(purgeRetiredEntries(), true);
  assert.equal(storage.getItem(retiredKey), null);
  assert.deepEqual(JSON.parse(storage.getItem(recoveryKey)), backup);
  assert.equal(storage.getItem(progressStorageKeys.player), activeBefore);
  assert.equal(storage.getItem('other-app'), 'untouched');
}

for (const source of [versionOneBackup, backup]) {
  const withEntries = structuredClone(source);
  withEntries.data.diaryEntries = retiredEntries;
  const expected = parseProgressBackupText(JSON.stringify(source));
  const result = parseProgressBackupText(JSON.stringify(withEntries));
  assert.deepEqual(result, expected);
  saveLocalProgressBackup(withEntries);
  assert.equal(storage.getItem(recoveryKey).includes('diaryEntries'), false);
  storage.setItem(retiredKey, 'invalid');
  const imported = writeProgressBackupToStorage(result.backup);
  assert.equal(storage.getItem(retiredKey), null);
  assert.deepEqual(imported.player, expected.backup.data.player);
  assert.deepEqual(imported.avatarConfig, expected.backup.data.avatarConfig);
  assert.deepEqual(imported.challengeReports, expected.backup.data.challengeReports);
  assert.equal(JSON.stringify(imported).includes('test-omitted-value'), false);
}

storage.setItem(recoveryKey, '{"data":{"diaryEntries":[');
assert.equal(purgeRetiredEntries(), true);
assert.equal(storage.getItem(recoveryKey), null);
assert.equal(storage.getItem(progressStorageKeys.player), activeBefore);
global.window = { get localStorage() { throw new Error('unavailable'); } };
assert.equal(purgeRetiredEntries(), false);
console.log('progress transfer checks passed');
