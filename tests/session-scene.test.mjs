import test from 'node:test';
import assert from 'node:assert/strict';
import { sessionState, sceneSquad } from '../src/session-scene.ts';

const now = 10_000;
const session = (id, age, tool = 'codex') => ({ id, tool, lastActive: now - age, subagent: false });

test('log age transitions from working to resting to earlier at the existing boundaries', () => {
  assert.equal(sessionState(session('a', 120), now), 'working');
  assert.equal(sessionState(session('a', 121), now), 'idle');
  assert.equal(sessionState(session('a', 900), now), 'idle');
  assert.equal(sessionState(session('a', 901), now), 'earlier');
  assert.equal(sessionState(session('a', -10), now), 'working');
  assert.equal(sessionState(session('a', 5000, 'ollama'), now), 'loaded');
});

test('arena bounds illustrated units, prioritizes newest activity, preserves input list', () => {
  const sessions = Array.from({ length: 12 }, (_, i) => session(String(i), i * 20, i % 2 ? 'claude' : 'codex'));
  sessions.push(session('local', 0, 'ollama'), session('old', 901, 'claude'));
  const before = [...sessions];
  assert.deepEqual(sceneSquad(sessions, now).map(s => s.id), ['0', '1', '2', '3', '4', '5']);
  assert.deepEqual(sessions, before);
  assert.deepEqual(sceneSquad([session('old', 1000)], now), []);
});
