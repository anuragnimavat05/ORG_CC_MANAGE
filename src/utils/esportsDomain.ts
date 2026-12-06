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

export function generateConversationalHindiTemplate(params: {
  topic: string;
  gameCategory: GameCategory;
  gameTitle: string;
  platform: SocialPlatform;
  durationSeconds: DurationFormat;
  angle: string;
}): Omit<ScriptRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> {
  const { topic, gameCategory, gameTitle, platform, durationSeconds, angle } = params;
  const cleanTopic = topic.trim() || `${gameTitle} Competitive Strategy Breakdown`;

  const hook = `क्या आपने देखा ${gameTitle} में ये insane clutch कैसे execute हुआ? पहले 3 seconds में ही पूरा momentum पलट गया!`;

  const voiceoverByDuration: Record<DurationFormat, string> = {
    15: `[00:00 - 00:03] भाई, अगर आप ${gameTitle} खेलते हो तो ये ${cleanTopic} बिल्कुल miss मत करना!\n[00:03 - 00:11] जब final zone rotation या critical round आता है, तब हमारा IGL हमेशा crossfire angle hold करता है और utility timing से opponent को freeze कर देता है।\n[00:11 - 00:15] आपको ये strategy कैसी लगी? Comments में बताओ और team को follow करो!`,
    30: `[00:00 - 00:03] क्या आपने सोचा है कि pro rosters ${gameTitle} के high-pressure lobby में हर बार ${cleanTopic} कैसे जीतते हैं?\n[00:03 - 00:14] ज़्यादातर squads सीधा aggressive push कर देते हैं, लेकिन हमारे IGL का call साफ था — पहले information gather करो, utility से choke point block करो और फिर clean trade लो।\n[00:14 - 00:24] जैसे ही third-party का खतरा आया, entry fragger ने instant cover लिया और anchor player ने 1v2 clutch निकाल कर पूरा round secure कर लिया।\n[00:24 - 00:30] ऐसे ही pro-level ${gameTitle} breakdowns के लिए अभी save करो और अपने squad को tag करो!`,
    45: `[00:00 - 00:04] Indian esports में आज हर कोई ${cleanTopic} की बात कर रहा है — लेकिन असली game sense कहाँ काम आया, चलिए breakdown करते हैं!\n[00:04 - 00:16] ${gameTitle} के इस crucial मुकाबले में शुरुआत से ही map control बहुत tight था। हमारी roster ने जल्दबाज़ी में fight लेने के बजाय edge-of-zone positioning और discipline को priority दी।\n[00:16 - 00:32] जब final phase शुरू हुआ, तब opponent team के पास high ground advantage था। लेकिन हमारे IGL ने double smoke wall और flash timing का ऐसा combo बनाया कि opponent का crosshair placement पूरी तरह टूट गया।\n[00:32 - 00:45] यही फर्क होता है casual lobby और tier-1 scrims के mindset में! अपनी राय comments में लिखो और ${platform} पर हमें follow करना मत भूलना।`,
    60: `[00:00 - 00:04] अगर आप भी ${gameTitle} के competitive scene को follow करते हो, तो ${cleanTopic} का ये tactical breakdown आपके gameplay को next level पर ले जाएगा!\n[00:04 - 00:18] सबसे पहले बात करते हैं early setup की। अक्सर teams rotation में ही अपना utility waste कर देती हैं, लेकिन यहाँ हमारे analyst और IGL ने पहले से ही opponent के default setup को read कर लिया था।\n[00:18 - 00:36] Mid-game में जब pressure बढ़ा, तब किसी ने solo hero play की कोशिश नहीं की। हर एक micro-adjustment, रिफ्लेक्स peek और cover fire बिल्कुल sync में था — जिसे हम true LAN discipline कहते हैं।\n[00:36 - 00:50] आखिरी 10 seconds में जब 2v3 situation बची, तब calm communication और exact reload timing ने हमें वो winning moment दिलाया।\n[00:50 - 01:00] क्या आपकी squad भी ऐसे ही callouts देती है? इस वीडियो को अपने teammates के साथ share करो और अगली बार किस match का breakdown चाहिए, नीचे comment करो!`,
  };

  const sceneDirections = `[00:00 - 00:03] Fast zoom-in on player cam + high-contrast Hindi kinetic typography overlay with electric blue stroke.\n[00:03 - ${
    durationSeconds - 6
  }s] Split-screen tactical replay of ${gameTitle} gameplay with minimap callout highlights and crisp weapon/utility SFX.\n[${
    durationSeconds - 6
  }s - ${durationSeconds}s] Team logo stinger + voiceover CTA + lower-third prompt to comment & share.`;

  const caption = `${cleanTopic} — पूरा tactical breakdown हिंदी में! 🔥 हमारी ${gameTitle} roster किस तरह high-pressure moments में composure रखती है, देखिए इस ${durationSeconds}s ${platform} में। अपने squad के IGL को अभी tag करो!`;

  const hashtags = `#IndianEsports #${gameTitle.replace(/\s+/g, '')} #EsportsIndia #HindiGaming #${
    gameCategory
  }Esports #GamingIndia #ProGaming`;

  return {
    title: `${gameTitle}: ${cleanTopic} (${angle})`.slice(0, 160),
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
