import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  isValidBlueprintId,
  validateScriptInput,
  validateCalendarPostInput,
} from './src/utils/esportsDomain';

const rulesText = fs.readFileSync('./firestore.rules', 'utf8');

function simulateScriptCreateRule(params: {
  authUid: string | null;
  emailVerified: boolean;
  docId: string;
  requestTime: string;
  payload: Record<string, unknown>;
}): 'ALLOWED' | 'PERMISSION_DENIED' {
  const { authUid, emailVerified, docId, requestTime, payload } = params;
  if (!authUid || !emailVerified) return 'PERMISSION_DENIED';
  if (!isValidBlueprintId(docId)) return 'PERMISSION_DENIED';

  const requiredKeys = [
    'ownerId',
    'title',
    'gameCategory',
    'gameTitle',
    'platform',
    'durationSeconds',
    'hook',
    'voiceover',
    'sceneDirections',
    'caption',
    'hashtags',
    'createdAt',
    'updatedAt',
  ];
  const keys = Object.keys(payload);
  if (keys.length !== requiredKeys.length) return 'PERMISSION_DENIED';
  for (const k of requiredKeys) {
    if (!keys.includes(k)) return 'PERMISSION_DENIED';
  }
  if (payload.ownerId !== authUid) return 'PERMISSION_DENIED';
  if (payload.createdAt !== requestTime || payload.updatedAt !== requestTime) {
    return 'PERMISSION_DENIED';
  }

  const check = validateScriptInput({
    title: String(payload.title ?? ''),
    gameCategory: payload.gameCategory as 'Mobile',
    gameTitle: String(payload.gameTitle ?? ''),
    platform: payload.platform as 'Instagram Reel',
    durationSeconds: Number(payload.durationSeconds),
    hook: String(payload.hook ?? ''),
    voiceover: String(payload.voiceover ?? ''),
    sceneDirections: String(payload.sceneDirections ?? ''),
    caption: String(payload.caption ?? ''),
    hashtags: String(payload.hashtags ?? ''),
  });

  return check.valid ? 'ALLOWED' : 'PERMISSION_DENIED';
}

const basePayload = {
  ownerId: 'user_123',
  title: 'BGMI Final Zone Hindi Script',
  gameCategory: 'Mobile',
  gameTitle: 'BGMI',
  platform: 'Instagram Reel',
  durationSeconds: 30,
  hook: 'क्या आपने ये 1v4 clutch देखा?',
  voiceover: 'पूरा Hindi voiceover script यहाँ है।',
  sceneDirections: '[00:00 - 00:03] Intro clip',
  caption: 'BGMI Hindi breakdown!',
  hashtags: '#IndianEsports #BGMI',
  createdAt: '2026-12-06T10:00:00Z',
  updatedAt: '2026-12-06T10:00:00Z',
};

test('firestore.rules file contains all required Eight Pillars security gates', () => {
  assert.ok(rulesText.includes("rules_version = '2';"));
  assert.ok(rulesText.includes('allow read, write: if false;'));
  assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
  assert.ok(rulesText.includes('resource.data.ownerId == request.auth.uid'));
  assert.ok(rulesText.includes('isValidScript(incoming())'));
  assert.ok(rulesText.includes('isValidVideoAsset(incoming())'));
  assert.ok(rulesText.includes('isValidCalendarPost(incoming())'));
});

test('Dirty Dozen #1: Identity Spoofing on Create returns PERMISSION_DENIED', () => {
  const res = simulateScriptCreateRule({
    authUid: 'attacker_uid',
    emailVerified: true,
    docId: 'scr_1',
    requestTime: '2026-12-06T10:00:00Z',
    payload: { ...basePayload, ownerId: 'victim_uid' },
  });
  assert.equal(res, 'PERMISSION_DENIED');
});

test('Dirty Dozen #2: Unverified Email Write returns PERMISSION_DENIED', () => {
  const res = simulateScriptCreateRule({
    authUid: 'user_123',
    emailVerified: false,
    docId: 'scr_1',
    requestTime: '2026-12-06T10:00:00Z',
    payload: basePayload,
  });
  assert.equal(res, 'PERMISSION_DENIED');
});

test('Dirty Dozen #3 & #4: Shadow Field Injection returns PERMISSION_DENIED', () => {
  const res = simulateScriptCreateRule({
    authUid: 'user_123',
    emailVerified: true,
    docId: 'scr_1',
    requestTime: '2026-12-06T10:00:00Z',
    payload: { ...basePayload, isAdmin: true },
  });
  assert.equal(res, 'PERMISSION_DENIED');
});

test('Dirty Dozen #7: Forged Client Timestamp returns PERMISSION_DENIED', () => {
  const res = simulateScriptCreateRule({
    authUid: 'user_123',
    emailVerified: true,
    docId: 'scr_1',
    requestTime: '2026-12-06T10:00:00Z',
    payload: { ...basePayload, createdAt: '2020-01-01T00:00:00Z' },
  });
  assert.equal(res, 'PERMISSION_DENIED');
});

test('Dirty Dozen #8: Path ID Poisoning returns PERMISSION_DENIED', () => {
  const res = simulateScriptCreateRule({
    authUid: 'user_123',
    emailVerified: true,
    docId: 'bad$id!with spaces',
    requestTime: '2026-12-06T10:00:00Z',
    payload: basePayload,
  });
  assert.equal(res, 'PERMISSION_DENIED');
});

test('Dirty Dozen #9 & #10: Oversized string and Enum Violation return PERMISSION_DENIED', () => {
  const oversized = simulateScriptCreateRule({
    authUid: 'user_123',
    emailVerified: true,
    docId: 'scr_1',
    requestTime: '2026-12-06T10:00:00Z',
    payload: { ...basePayload, voiceover: 'x'.repeat(5000) },
  });
  assert.equal(oversized, 'PERMISSION_DENIED');

  const badEnum = simulateScriptCreateRule({
    authUid: 'user_123',
    emailVerified: true,
    docId: 'scr_1',
    requestTime: '2026-12-06T10:00:00Z',
    payload: { ...basePayload, durationSeconds: 120 },
  });
  assert.equal(badEnum, 'PERMISSION_DENIED');
});

test('Dirty Dozen #12: Value Poisoning on CalendarPost date regex returns PERMISSION_DENIED', () => {
  const check = validateCalendarPostInput({
    title: 'Post',
    videoId: 'vid_1',
    platform: 'Instagram Reel',
    gameCategory: 'Mobile',
    gameTitle: 'BGMI',
    scheduledDate: 'not-a-date',
    scheduledTime: '18:00',
    caption: 'Hindi caption',
    hashtags: '#BGMI',
    publishStatus: 'Queued',
  });
  assert.equal(check.valid, false);
});
