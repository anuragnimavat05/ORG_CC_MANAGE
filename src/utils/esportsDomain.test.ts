import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidBlueprintId,
  validateScriptInput,
  validateVideoInput,
  validateCalendarPostInput,
  calculateDashboardKpis,
  advanceProductionStatus,
  generateConversationalHindiTemplate,
  cleanVoiceoverForTts,
  buildKineticSubtitleChunks,
  getActiveSubtitleChunkAtTime,
  formatTelegramReelCaption,
  ScriptRecord,
  VideoAssetRecord,
  CalendarPostRecord,
} from './esportsDomain';

test('isValidBlueprintId enforces alphanumeric hyphen/underscore and length bounds', () => {
  assert.equal(isValidBlueprintId('scr_bgmi_01'), true);
  assert.equal(isValidBlueprintId(''), false);
  assert.equal(isValidBlueprintId('invalid id with spaces'), false);
  assert.equal(isValidBlueprintId('bad$char!'), false);
  assert.equal(isValidBlueprintId('a'.repeat(129)), false);
});

test('cleanVoiceoverForTts strips timestamp brackets and preserves Hinglish dialogue', () => {
  const raw = '[00:00 - 00:03] भाई, ये BGMI clutch देखो!\n[00:03 - 00:15] Follow R9VE for daily esports updates!';
  const cleaned = cleanVoiceoverForTts(raw);
  assert.equal(cleaned.includes('[00:00'), false);
  assert.equal(cleaned.includes('Follow R9VE for daily esports updates!'), true);
});

test('buildKineticSubtitleChunks splits voiceover into 3-4 word timed chunks across audio duration', () => {
  const raw =
    '[00:00 - 00:03] भाई ये BGMI insane clutch देखो और पूरा meta समझो Follow R9VE for daily esports updates!';
  const chunks = buildKineticSubtitleChunks(raw, 16, 4);
  assert.equal(chunks.length, 4);
  assert.equal(chunks[0].words.length, 4);
  assert.equal(chunks[0].startSec, 0);
  assert.equal(chunks[chunks.length - 1].endSec, 16);

  const activeMid = getActiveSubtitleChunkAtTime(chunks, 2.5);
  assert.notEqual(activeMid, null);
  assert.equal(activeMid?.chunk.index, 0);
  assert.equal(activeMid && activeMid.activeWordIndex >= 0 && activeMid.activeWordIndex < 4, true);
});

test('formatTelegramReelCaption formats R9VE title, Hinglish caption, and hashtags under 1024 chars', () => {
  const formatted = formatTelegramReelCaption({
    title: '[R9] BGMI Erangel 1v3 Insane Clutch',
    caption: 'भाई ये insane clutch देखो! ' + 'रोमांचक मैच '.repeat(120),
    hashtags: '#R9VE #R9Esports #BGMI #IndianEsports',
  });
  assert.equal(formatted.length <= 1024, true);
  assert.equal(formatted.includes('[R9] BGMI Erangel 1v3 Insane Clutch'), true);
  assert.equal(formatted.includes('#R9VE #R9Esports'), true);
});

test('validateScriptInput accepts valid R9VE Hinglish scripts and rejects invalid formats', () => {
  const template = generateConversationalHindiTemplate({
    topic: 'BMPS Grand Finals Zone Rotation',
    gameCategory: 'Mobile',
    gameTitle: 'BGMI',
    platform: 'Instagram Reel',
    durationSeconds: 30,
    angle: 'IGL Tactical Breakdown',
  });

  const validCheck = validateScriptInput(template);
  assert.equal(validCheck.valid, true);
  assert.equal(template.voiceover.includes('Follow R9VE for daily esports updates!'), true);

  const invalidDuration = validateScriptInput({
    ...template,
    durationSeconds: 90,
  });
  assert.equal(invalidDuration.valid, false);

  const oversizedVoiceover = validateScriptInput({
    ...template,
    voiceover: 'क'.repeat(4005),
  });
  assert.equal(oversizedVoiceover.valid, false);
});

test('validateCalendarPostInput enforces ISO date and 24-hour time formats', () => {
  const validPost = validateCalendarPostInput({
    title: 'BGMI Final Circle Reel',
    videoId: 'vid_bgmi_01',
    platform: 'Instagram Reel',
    gameCategory: 'Mobile',
    gameTitle: 'BGMI',
    scheduledDate: '2026-12-10',
    scheduledTime: '19:30',
    caption: 'क्या आपकी squad ये rotation कर सकती है?',
    hashtags: '#IndianEsports #BGMI',
    publishStatus: 'Queued',
  });
  assert.equal(validPost.valid, true);

  const badDate = validateCalendarPostInput({
    title: 'BGMI Final Circle Reel',
    videoId: 'vid_bgmi_01',
    platform: 'Instagram Reel',
    gameCategory: 'Mobile',
    gameTitle: 'BGMI',
    scheduledDate: '10/12/2026',
    scheduledTime: '19:30',
    caption: 'क्या आपकी squad ये rotation कर सकती है?',
    hashtags: '#IndianEsports #BGMI',
    publishStatus: 'Queued',
  });
  assert.equal(badDate.valid, false);
});

test('advanceProductionStatus progresses sequentially through all 5 stages', () => {
  assert.equal(advanceProductionStatus('Scripting'), 'Voiceover Recorded');
  assert.equal(advanceProductionStatus('Voiceover Recorded'), 'Editing');
  assert.equal(advanceProductionStatus('Editing'), 'Ready for Review');
  assert.equal(advanceProductionStatus('Ready for Review'), 'Approved');
  assert.equal(advanceProductionStatus('Approved'), 'Approved');
});

test('calculateDashboardKpis accurately tallies total, published, and pending content', () => {
  const scripts: ScriptRecord[] = [
    {
      id: 'scr_1',
      ownerId: 'u1',
      title: 'BGMI Clutch Breakdown',
      gameCategory: 'Mobile',
      gameTitle: 'BGMI',
      platform: 'Instagram Reel',
      durationSeconds: 30,
      hook: 'Hook',
      voiceover: 'Voiceover',
      sceneDirections: 'Scene',
      caption: 'Caption',
      hashtags: '#BGMI',
      createdAt: '2026-12-06T00:00:00Z',
      updatedAt: '2026-12-06T00:00:00Z',
    },
  ];
  const videos: VideoAssetRecord[] = [
    {
      id: 'vid_1',
      ownerId: 'u1',
      title: 'BGMI Clutch Final Cut',
      scriptId: 'scr_1',
      scriptTitle: 'BGMI Clutch Breakdown',
      gameCategory: 'Mobile',
      gameTitle: 'BGMI',
      platform: 'Instagram Reel',
      durationSeconds: 30,
      videoFileName: 'bgmi_clutch_30s.mp4',
      thumbnailUrl: '/thumb.jpg',
      caption: 'Caption',
      hashtags: '#BGMI',
      productionStatus: 'Approved',
      editorName: 'Rohan V.',
      createdAt: '2026-12-06T00:00:00Z',
      updatedAt: '2026-12-06T00:00:00Z',
    },
  ];
  const posts: CalendarPostRecord[] = [
    {
      id: 'post_1',
      ownerId: 'u1',
      title: 'BGMI Reel Drop',
      videoId: 'vid_1',
      platform: 'Instagram Reel',
      gameCategory: 'Mobile',
      gameTitle: 'BGMI',
      scheduledDate: '2026-12-08',
      scheduledTime: '18:00',
      caption: 'Caption',
      hashtags: '#BGMI',
      publishStatus: 'Queued',
      createdAt: '2026-12-06T00:00:00Z',
      updatedAt: '2026-12-06T00:00:00Z',
    },
    {
      id: 'post_2',
      ownerId: 'u1',
      title: 'Valorant Shorts Drop',
      videoId: 'vid_1',
      platform: 'YouTube Shorts',
      gameCategory: 'PC',
      gameTitle: 'Valorant',
      scheduledDate: '2026-12-05',
      scheduledTime: '20:00',
      caption: 'Caption',
      hashtags: '#Valorant',
      publishStatus: 'Published',
      createdAt: '2026-12-05T00:00:00Z',
      updatedAt: '2026-12-05T00:00:00Z',
    },
  ];

  const kpis = calculateDashboardKpis(scripts, videos, posts);
  assert.equal(kpis.totalContentProduced, 2);
  assert.equal(kpis.publishedPosts, 1);
  assert.equal(kpis.pendingPosts, 1);
  assert.equal(kpis.approvedVideos, 1);
  assert.equal(kpis.instagramCount, 1);
  assert.equal(kpis.youtubeCount, 1);
});
