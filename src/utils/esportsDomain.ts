export type GameCategory = 'Mobile' | 'PC' | 'Console';
export type SocialPlatform = 'Instagram Reel' | 'YouTube Shorts';
export type DurationFormat = 15 | 30 | 45 | 60;

export type ProductionStatus =
  | 'Scripting'
  | 'Voiceover Recorded'
  | 'Editing'
  | 'Ready for Review'
  | 'Approved';

export type PublishStatus =
  | 'Draft'
  | 'Queued'
  | 'Awaiting API Credentials'
  | 'Published'
  | 'Failed';

export interface ScriptRecord {
  id: string;
  ownerId: string;
  title: string;
  gameCategory: GameCategory;
  gameTitle: string;
  platform: SocialPlatform;
  durationSeconds: DurationFormat;
  hook: string;
  voiceover: string;
  sceneDirections: string;
  caption: string;
  hashtags: string;
  createdAt: string;
  updatedAt: string;
}

export interface VideoAssetRecord {
  id: string;
  ownerId: string;
  title: string;
  scriptId: string;
  scriptTitle: string;
  gameCategory: GameCategory;
  gameTitle: string;
  platform: SocialPlatform;
  durationSeconds: DurationFormat;
  videoFileName: string;
  thumbnailUrl: string;
  caption: string;
  hashtags: string;
  productionStatus: ProductionStatus;
  editorName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarPostRecord {
  id: string;
  ownerId: string;
  title: string;
  videoId: string;
  platform: SocialPlatform;
  gameCategory: GameCategory;
  gameTitle: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:MM
  caption: string;
  hashtags: string;
  publishStatus: PublishStatus;
  createdAt: string;
  updatedAt: string;
}

export interface VerifiedNewsTopic {
  id: string;
  title: string;
  gameCategory: GameCategory;
  gameTitle: string;
  sourceName: string;
  sourceUrl: string;
  publishedDate: string;
  factualSummary: string;
  hindiContentAngle: string;
}

export interface ActivityItem {
  id: string;
  type: 'script' | 'video' | 'calendar' | 'publishing';
  title: string;
  detail: string;
  timestamp: string;
}

// Blueprint Constants & Regex Patterns (synchronized with firebase-blueprint.json & firestore.rules)
export const BLUEPRINT_CONSTRAINTS = {
  ID_REGEX: /^[a-zA-Z0-9_\-]+$/,
  DATE_REGEX: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  TIME_REGEX: /^[0-9]{2}:[0-9]{2}$/,
  MAX_ID_LEN: 128,
  MAX_TITLE_LEN: 160,
  MAX_GAME_TITLE_LEN: 80,
  MAX_HOOK_LEN: 600,
  MAX_VOICEOVER_LEN: 4000,
  MAX_SCENE_DIRECTIONS_LEN: 3000,
  MAX_CAPTION_LEN: 2200,
  MAX_HASHTAGS_LEN: 500,
  MAX_FILENAME_LEN: 240,
  MAX_URL_LEN: 500,
  MAX_EDITOR_LEN: 80,
  GAME_CATEGORIES: ['Mobile', 'PC', 'Console'] as const,
  PLATFORMS: ['Instagram Reel', 'YouTube Shorts'] as const,
  DURATIONS: [15, 30, 45, 60] as const,
  PRODUCTION_STATUSES: [
    'Scripting',
    'Voiceover Recorded',
    'Editing',
    'Ready for Review',
    'Approved',
  ] as const,
  PUBLISH_STATUSES: [
    'Draft',
    'Queued',
    'Awaiting API Credentials',
    'Published',
    'Failed',
  ] as const,
};

export function isValidBlueprintId(id: unknown): id is string {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= BLUEPRINT_CONSTRAINTS.MAX_ID_LEN &&
    BLUEPRINT_CONSTRAINTS.ID_REGEX.test(id)
  );
}

export function validateScriptInput(input: {
  title: string;
  gameCategory: GameCategory;
  gameTitle: string;
  platform: SocialPlatform;
  durationSeconds: number;
  hook: string;
  voiceover: string;
  sceneDirections: string;
  caption: string;
  hashtags: string;
}): { valid: boolean; error?: string } {
  if (!input.title.trim()) return { valid: false, error: 'Script title is required.' };
  if (input.title.trim().length > BLUEPRINT_CONSTRAINTS.MAX_TITLE_LEN) {
    return { valid: false, error: 'Script title exceeds 160 characters.' };
  }
  if (!BLUEPRINT_CONSTRAINTS.GAME_CATEGORIES.includes(input.gameCategory)) {
    return { valid: false, error: 'Invalid game category.' };
  }
  if (!input.gameTitle.trim() || input.gameTitle.trim().length > BLUEPRINT_CONSTRAINTS.MAX_GAME_TITLE_LEN) {
    return { valid: false, error: 'Game title is required (max 80 chars).' };
  }
  if (!BLUEPRINT_CONSTRAINTS.PLATFORMS.includes(input.platform)) {
    return { valid: false, error: 'Invalid social platform.' };
  }
  if (!BLUEPRINT_CONSTRAINTS.DURATIONS.includes(input.durationSeconds as DurationFormat)) {
    return { valid: false, error: 'Duration must be 15, 30, 45, or 60 seconds.' };
  }
  if (!input.hook.trim() || input.hook.trim().length > BLUEPRINT_CONSTRAINTS.MAX_HOOK_LEN) {
    return { valid: false, error: 'Hindi hook is required (max 600 chars).' };
  }
  if (!input.voiceover.trim() || input.voiceover.trim().length > BLUEPRINT_CONSTRAINTS.MAX_VOICEOVER_LEN) {
    return { valid: false, error: 'Hindi voiceover is required (max 4000 chars).' };
  }
  if (
    !input.sceneDirections.trim() ||
    input.sceneDirections.trim().length > BLUEPRINT_CONSTRAINTS.MAX_SCENE_DIRECTIONS_LEN
  ) {
    return { valid: false, error: 'Scene directions are required (max 3000 chars).' };
  }
  if (!input.caption.trim() || input.caption.trim().length > BLUEPRINT_CONSTRAINTS.MAX_CAPTION_LEN) {
    return { valid: false, error: 'Caption is required (max 2200 chars).' };
  }
  if (!input.hashtags.trim() || input.hashtags.trim().length > BLUEPRINT_CONSTRAINTS.MAX_HASHTAGS_LEN) {
    return { valid: false, error: 'Hashtags are required (max 500 chars).' };
  }
  return { valid: true };
}

export function validateVideoInput(input: {
  title: string;
  scriptId: string;
  scriptTitle: string;
  gameCategory: GameCategory;
  gameTitle: string;
  platform: SocialPlatform;
  durationSeconds: number;
  videoFileName: string;
  thumbnailUrl: string;
  caption: string;
  hashtags: string;
  productionStatus: ProductionStatus;
  editorName: string;
}): { valid: boolean; error?: string } {
  if (!input.title.trim()) return { valid: false, error: 'Video title is required.' };
  if (!isValidBlueprintId(input.scriptId)) {
    return { valid: false, error: 'Valid script association ID is required.' };
  }
  if (!input.videoFileName.trim()) {
    return { valid: false, error: 'Video file name is required.' };
  }
  if (!input.editorName.trim()) {
    return { valid: false, error: 'Assigned editor name is required.' };
  }
  if (!BLUEPRINT_CONSTRAINTS.PRODUCTION_STATUSES.includes(input.productionStatus)) {
    return { valid: false, error: 'Invalid production status.' };
  }
  return { valid: true };
}

export function validateCalendarPostInput(input: {
  title: string;
  videoId: string;
  platform: SocialPlatform;
  gameCategory: GameCategory;
  gameTitle: string;
  scheduledDate: string;
  scheduledTime: string;
  caption: string;
  hashtags: string;
  publishStatus: PublishStatus;
}): { valid: boolean; error?: string } {
  if (!input.title.trim()) return { valid: false, error: 'Post campaign title is required.' };
  if (!isValidBlueprintId(input.videoId)) {
    return { valid: false, error: 'Invalid linked video ID.' };
  }
  if (!BLUEPRINT_CONSTRAINTS.DATE_REGEX.test(input.scheduledDate)) {
    return { valid: false, error: 'Scheduled date must be in YYYY-MM-DD format.' };
  }
  if (!BLUEPRINT_CONSTRAINTS.TIME_REGEX.test(input.scheduledTime)) {
    return { valid: false, error: 'Scheduled time must be in HH:MM format.' };
  }
  if (!input.caption.trim()) {
    return { valid: false, error: 'Post caption is required.' };
  }
  if (!input.hashtags.trim()) {
    return { valid: false, error: 'Hashtags are required.' };
  }
  if (!BLUEPRINT_CONSTRAINTS.PUBLISH_STATUSES.includes(input.publishStatus)) {
    return { valid: false, error: 'Invalid publish status.' };
  }
  return { valid: true };
}

export function calculateDashboardKpis(
  scripts: ScriptRecord[],
  videos: VideoAssetRecord[],
  posts: CalendarPostRecord[]
) {
  const publishedPosts = posts.filter((p) => p.publishStatus === 'Published').length;
  const pendingPosts = posts.filter((p) => p.publishStatus !== 'Published').length;
  const totalContentProduced = scripts.length + videos.length;
  const approvedVideos = videos.filter((v) => v.productionStatus === 'Approved').length;
  const videosInProduction = videos.filter((v) => v.productionStatus !== 'Approved').length;
  const instagramCount = posts.filter((p) => p.platform === 'Instagram Reel').length;
  const youtubeCount = posts.filter((p) => p.platform === 'YouTube Shorts').length;

  return {
    totalContentProduced,
    publishedPosts,
    pendingPosts,
    scriptsCount: scripts.length,
    videosCount: videos.length,
    approvedVideos,
    videosInProduction,
    instagramCount,
    youtubeCount,
  };
}

export function advanceProductionStatus(current: ProductionStatus): ProductionStatus {
  const order: ProductionStatus[] = [
    'Scripting',
    'Voiceover Recorded',
    'Editing',
    'Ready for Review',
    'Approved',
  ];
  const idx = order.indexOf(current);
  if (idx === -1 || idx === order.length - 1) return 'Approved';
  return order[idx + 1];
}

export function cleanVoiceoverForTts(rawVoiceover: string): string {
  return rawVoiceover
    .replace(/\[[0-9]{2}:[0-9]{2}\s*-\s*[0-9]{2}:[0-9]{2}s?\]/gi, '')
    .replace(/\[[0-9]+s?\s*-\s*[0-9]+s?\]/gi, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\([^)]*SFX[^)]*\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface SubtitleChunk {
  index: number;
  text: string;
  words: string[];
  startSec: number;
  endSec: number;
}

export function buildKineticSubtitleChunks(
  rawVoiceover: string,
  totalDurationSec: number,
  wordsPerChunk = 4
): SubtitleChunk[] {
  const cleaned = cleanVoiceoverForTts(rawVoiceover);
  if (!cleaned) return [];

  const allWords = cleaned.split(/\s+/).filter(Boolean);
  if (allWords.length === 0) return [];

  const safeDuration = Math.max(1, totalDurationSec);
  const safeWordsPerChunk = Math.max(2, Math.min(5, wordsPerChunk));
  const groups: string[][] = [];

  for (let i = 0; i < allWords.length; i += safeWordsPerChunk) {
    groups.push(allWords.slice(i, i + safeWordsPerChunk));
  }

  const slotDuration = safeDuration / groups.length;

  return groups.map((words, idx) => {
    const startSec = Number((idx * slotDuration).toFixed(3));
    const endSec = Number(
      (idx === groups.length - 1 ? safeDuration : (idx + 1) * slotDuration).toFixed(3)
    );
    return {
      index: idx,
      text: words.join(' '),
      words,
      startSec,
      endSec,
    };
  });
}

export function getActiveSubtitleChunkAtTime(
  chunks: SubtitleChunk[],
  currentTimeSec: number
): { chunk: SubtitleChunk; activeWordIndex: number } | null {
  if (chunks.length === 0) return null;
  const clampedTime = Math.max(0, currentTimeSec);
  const found =
    chunks.find((c) => clampedTime >= c.startSec && clampedTime <= c.endSec) ||
    chunks[chunks.length - 1];

  const span = Math.max(0.05, found.endSec - found.startSec);
  const ratio = Math.min(0.999, Math.max(0, (clampedTime - found.startSec) / span));
  const activeWordIndex = Math.floor(ratio * found.words.length);

  return {
    chunk: found,
    activeWordIndex,
  };
}

export function formatTelegramReelCaption(params: {
  title: string;
  caption: string;
  hashtags: string;
}): string {
  const cleanTitle = (params.title || 'R9VE [R9] Esports Reel').trim();
  const cleanCaption = (params.caption || '').trim();
  const cleanTags = (params.hashtags || '#R9VE #R9Esports #IndianEsports').trim();

  const combined = `🎬 ${cleanTitle}\n\n${cleanCaption}\n\n${cleanTags}`.trim();
  if (combined.length <= 1024) {
    return combined;
  }

  // Safely preserve title and hashtags while trimming caption body to fit 1024 chars
  const headerAndFooterLen = cleanTitle.length + cleanTags.length + 16;
  const maxBodyLen = Math.max(80, 1024 - headerAndFooterLen);
  const truncatedBody = `${cleanCaption.slice(0, maxBodyLen - 3).trim()}...`;
  return `🎬 ${cleanTitle}\n\n${truncatedBody}\n\n${cleanTags}`.slice(0, 1024);
}

export function generateConversationalHindiTemplate(params: {
  topic: string;
  gameCategory: GameCategory;
  gameTitle: string;
  platform: SocialPlatform;
  durationSeconds: DurationFormat;
  angle: string;
}): Omit<ScriptRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> {
  const { topic, gameCategory, gameTitle, platform, durationSeconds, angle } = params;
  const cleanTopic = topic.trim() || `${gameTitle} Pro Scene Breakdown`;

  const hook = `भाई, ${gameTitle} pro scene में अभी-अभी एक insane upset और clutch देखने को मिला है! पहले 3 seconds देखो, पूरा meta हिल गया!`;

  const voiceoverByDuration: Record<DurationFormat, string> = {
    15: `[00:00 - 00:03] भाई, अगर आप ${gameTitle} follow करते हो तो ये ${cleanTopic} बिल्कुल miss मत करना!\n[00:03 - 00:11] LAN pressure के बीच जब final zone rotation आया, तब IGL ने insane clutch निकाल कर पूरी lobby को shock कर दिया।\n[00:11 - 00:15] आपको ये play कैसा लगा? Comments में बताओ — Follow R9VE for daily esports updates!`,
    30: `[00:00 - 00:03] भाई, ${gameTitle} में ये ${cleanTopic} देखकर पूरी Indian esports community हिल गई है!\n[00:03 - 00:14] सबको लगा था round हाथ से निकल गया, लेकिन यहाँ roster ने बिना panic किए crossfire setup किया और opponent के aggressive push को punish कर दिया।\n[00:14 - 00:24] जैसे ही third-party आया, हमारे fragger ने 1v3 insane clutch निकाल कर पूरा momentum R9VE के नाम कर लिया!\n[00:24 - 00:30] अपने squad को अभी tag करो — Follow R9VE for daily esports updates!`,
    45: `[00:00 - 00:04] Indian pro scene में आज हर जगह ${cleanTopic} की बात हो रही है — चलो R9VE [R9] style में इसका असली breakdown करते हैं!\n[00:04 - 00:16] ${gameTitle} के इस high-stakes match में शुरुआत से ही lobby बहुत sweaty थी। नए patch और nerf के बाद ज्यादातर teams पुराना meta चला रही थीं।\n[00:16 - 00:32] लेकिन जब decisive moment आया, तब IGL ने out-of-the-box rotation call लिया, double smoke wall डाली और एक insane upset के साथ पूरा table पलट दिया!\n[00:32 - 00:45] क्या आपकी five-stack या squad में ये LAN composure है? नीचे comment करो — Follow R9VE for daily esports updates!`,
    60: `[00:00 - 00:04] भाई, ${gameTitle} के competitive pro scene में ${cleanTopic} ने सबके होश उड़ा दिए हैं! आखिर ये insane upset हुआ कैसे?\n[00:04 - 00:18] सबसे पहले देखो early game setup। जब बाकी rosters roster leak और meta nerf से परेशान थीं, यहाँ IGL ने बिल्कुल fresh utility counter तैयार रखा था।\n[00:18 - 00:36] Mid-game में जब third-party push आया, तब एक भी player ने solo hero play नहीं किया। हर trade, हर flash timing और crosshair placement बिल्कुल LAN championship level पर था।\n[00:36 - 00:50] आखिरी 10 seconds में 1v3 situation से जो insane clutch निकला, उसने साबित कर दिया कि असली game sense किसे कहते हैं!\n[00:50 - 01:00] इस reel को अपने squad के साथ share करो — Follow R9VE for daily esports updates!`,
  };

  const sceneDirections = `[00:00 - 00:03] Fast zoom-in on player cam + R9VE [R9] electric blue kinetic Hinglish text hook.\n[00:03 - ${
    durationSeconds - 6
  }s] High-tempo ${gameTitle} replay cut with minimap zoom, bass-boosted SFX, and key English callout popups (CLUTCH / INSANE UPSET / PRO SCENE).\n[${
    durationSeconds - 6
  }s - ${durationSeconds}s] R9VE [R9] clan emblem stinger + voiceover CTA: "Follow R9VE for daily esports updates!"`;

  const caption = `${cleanTopic} — R9VE [R9] Hinglish Breakdown! 🔥 ${gameTitle} pro scene का सबसे insane clutch और meta update देखिए इस ${durationSeconds}s ${platform} में। अपने squad को tag करो! Follow R9VE for daily esports updates!`;

  const hashtags = `#R9VE #R9Esports #IndianEsports #${gameTitle.replace(/\s+/g, '')} #HinglishGaming #${
    gameCategory
  }Esports #ProScene #EsportsIndia`;

  return {
    title: `[R9] ${gameTitle}: ${cleanTopic} (${angle})`.slice(0, 160),
    gameCategory,
    gameTitle,
    platform,
    durationSeconds,
    hook,
    voiceover: voiceoverByDuration[durationSeconds],
    sceneDirections,
    caption,
    hashtags,
  };
}
