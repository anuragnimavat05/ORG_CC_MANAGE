import {
  ScriptRecord,
  VideoAssetRecord,
  CalendarPostRecord,
  VerifiedNewsTopic,
  ActivityItem,
} from './esportsDomain';

export const ASSET_IMAGES = {
  directorAvatar: '/src/assets/images/esports_director_avatar_1796579853702.jpg',
  mobileLanStage: '/src/assets/images/thumb_mobile_lan_stage_1796579855278.jpg',
  pcTacticalArena: '/src/assets/images/thumb_pc_tactical_arena_1796579856096.jpg',
  consoleShowdown: '/src/assets/images/thumb_console_showdown_1796579857138.jpg',
};

export const INITIAL_SCRIPTS: ScriptRecord[] = [
  {
    id: 'scr_bgmi_final_zone',
    ownerId: 'local_workspace',
    title: '[R9] BGMI Pro Series: Erangel Bridge Block & 1v3 Insane Clutch',
    gameCategory: 'Mobile',
    gameTitle: 'BGMI',
    platform: 'Instagram Reel',
    durationSeconds: 30,
    hook: 'भाई, क्या आपने देखा Erangel military bridge पर R9VE के IGL ने 1v3 insane clutch कैसे निकाला? सिर्फ 4 गोलियाँ बची थीं!',
    voiceover:
      '[00:00 - 00:03] भाई, जब final zone military base पर shift हुआ, तो 4 squads bridge camp कर रही थीं।\n[00:03 - 00:14] हमारे R9VE IGL ने सीधा गाड़ी rush करने के बजाय double smoke wall डाली और buggy को hard cover बनाया।\n[00:14 - 00:24] जैसे ही opponent के entry fragger ने wide peek किया, DBS के दो clean shots और molotov से पूरा bridge clear — क्या insane upset था!\n[00:24 - 00:30] आपको ये zone rotation call कैसा लगा? अपने squad को tag करो — and follow R9VE for daily esports updates!',
    sceneDirections:
      '[00:00 - 00:03] Close-up LAN stage player reaction + R9VE [R9] electric blue Hinglish hook.\n[00:03 - 00:24] 60fps BGMI spectator map overlay showing smoke wall path + slow-mo DBS knockdowns.\n[00:24 - 00:30] R9VE [R9] outro stinger + CTA: Follow R9VE for daily esports updates!',
    caption:
      'Erangel bridge block तोड़ने का असली R9VE [R9] तरीका! 🔥 देखिए हमारे IGL ने किस तरह pro scene lobby में 1v3 insane clutch निकाला। Follow R9VE for daily esports updates!',
    hashtags:
      '#R9VE #R9Esports #BGMI #IndianEsports #BGMIClutch #MobileEsports #HinglishGaming #ProScene',
    createdAt: '2026-12-05T11:20:00Z',
    updatedAt: '2026-12-05T14:10:00Z',
  },
  {
    id: 'scr_val_ascent_retake',
    ownerId: 'local_workspace',
    title: '[R9] Valorant South Asia: Ascent A-Site 2v4 Retake & Meta Breakdown',
    gameCategory: 'PC',
    gameTitle: 'Valorant',
    platform: 'YouTube Shorts',
    durationSeconds: 45,
    hook: 'Ascent A-Site पर spike plant हो चुका है और 2v4 situation है — फिर भी R9VE roster ने बिना एक भी player खोए retake कैसे किया?',
    voiceover:
      '[00:00 - 00:04] Valorant pro scene में अक्सर teams 2v4 retake देखकर save call ले लेती हैं, लेकिन यहाँ R9VE की comms बिल्कुल locked-in थीं।\n[00:04 - 00:18] नए agent nerf के बाद भी Sova ने recon bolt से heaven और generator clear किए, जबकि Omen ने tree door पर one-way paranoia flash डाला।\n[00:18 - 00:34] जैसे ही post-plant lineups वाला player पीछे हटा, हमारे duelist ने clean swing लेकर double headshot निकाला और half-defuse bait से round clutch कर लिया!\n[00:34 - 00:45] यही होता है tier-1 LAN discipline! इस शॉर्ट को अपने five-stack में भेजो — and follow R9VE for daily esports updates!',
    sceneDirections:
      '[00:00 - 00:04] Split-screen Ascent minimap + R9VE [R9] player headset comms waveform.\n[00:04 - 00:34] Tactical freeze-frame pointing to Sova dart bounce & Omen flash trajectory.\n[00:34 - 00:45] R9VE [R9] Round Won banner + Hinglish CTA.',
    caption:
      'Ascent A-Site पर 2v4 retake का textbook R9VE [R9] execution! 🎯 Follow R9VE for daily esports updates!',
    hashtags:
      '#R9VE #R9Esports #ValorantIndia #ValorantSouthAsia #IndianEsports #PCEsports #HinglishEsports',
    createdAt: '2026-12-05T16:45:00Z',
    updatedAt: '2026-12-05T18:00:00Z',
  },
  {
    id: 'scr_cs2_inferno_upset',
    ownerId: 'local_workspace',
    title: '[R9] CS2 Pro Circuit: Inferno Banana Control & Eco Round Insane Upset',
    gameCategory: 'PC',
    gameTitle: 'CS2',
    platform: 'Instagram Reel',
    durationSeconds: 15,
    hook: 'सिर्फ Deagle और एक flashbang से full-buy roster को कैसे wipe किया? ये CS2 eco round upset देखो!',
    voiceover:
      '[00:00 - 00:03] भाई, CS2 LAN qualifier में जब score 11-11 पर अटका हो, तब eco round ही असली परीक्षा होती है!\n[00:03 - 00:11] Banana पर pop-flash के साथ हमारे entry ने दो one-deags मारे और AWP उठाकर पूरा round clutch कर दिया!\n[00:11 - 00:15] क्या आप ये flick मार पाते? Comments में बताओ — and follow R9VE for daily esports updates!',
    sceneDirections:
      '[00:00 - 00:03] Fast Deagle inspect + LAN crowd reaction.\n[00:03 - 00:11] Slow-motion pop-flash & double headshot replay on Inferno Banana.\n[00:11 - 00:15] R9VE [R9] scoreboard graphic + CTA.',
    caption:
      'Inferno Banana पर Deagle eco round insane upset! 🔥 Follow R9VE for daily esports updates!',
    hashtags: '#R9VE #R9Esports #CS2 #CounterStrike2 #IndianEsports #PCEsports #HinglishGaming',
    createdAt: '2026-12-06T08:15:00Z',
    updatedAt: '2026-12-06T08:30:00Z',
  },
];

export const INITIAL_VIDEOS: VideoAssetRecord[] = [
  {
    id: 'vid_bgmi_bridge_cut',
    ownerId: 'local_workspace',
    title: 'BGMI Erangel Bridge 1v3 Clutch — Final Master Cut',
    scriptId: 'scr_bgmi_final_zone',
    scriptTitle: 'BGMI Pro Series: Erangel Bridge Block & 1v3 Clutch Breakdown',
    gameCategory: 'Mobile',
    gameTitle: 'BGMI',
    platform: 'Instagram Reel',
    durationSeconds: 30,
    videoFileName: 'BGMI_Erangel_Bridge_Clutch_30s_9x16.mp4',
    thumbnailUrl: ASSET_IMAGES.mobileLanStage,
    caption:
      'Erangel bridge block तोड़ने का असली तरीका! 🔥 देखिए हमारे IGL ने किस तरह high-pressure lobby में 1v3 clutch निकाल कर chicken dinner secure किया। अपनी squad को tag करो!',
    hashtags:
      '#BGMI #IndianEsports #BGMIIndia #BGMIClutch #MobileEsports #HindiGaming #EsportsIndia',
    productionStatus: 'Approved',
    editorName: 'Aarav Kulkarni',
    createdAt: '2026-12-05T15:00:00Z',
    updatedAt: '2026-12-06T07:30:00Z',
  },
  {
    id: 'vid_val_ascent_cut',
    ownerId: 'local_workspace',
    title: 'Valorant Ascent 2v4 Retake Breakdown — Vertical Edit v2',
    scriptId: 'scr_val_ascent_retake',
    scriptTitle: 'Valorant South Asia Split: Ascent A-Site 2v4 Retake Utility Combo',
    gameCategory: 'PC',
    gameTitle: 'Valorant',
    platform: 'YouTube Shorts',
    durationSeconds: 45,
    videoFileName: 'VAL_Ascent_Retake_45s_Shorts.mp4',
    thumbnailUrl: ASSET_IMAGES.pcTacticalArena,
    caption:
      'Ascent A-Site पर 2v4 retake का textbook execution! 🎯 क्या आपकी Valorant five-stack भी ऐसी utility sync रखती है? नीचे comment करके बताओ।',
    hashtags:
      '#ValorantIndia #ValorantSouthAsia #IndianEsports #PCEsports #ValorantShorts #HindiEsports',
    productionStatus: 'Ready for Review',
    editorName: 'Vikramjit Sen',
    createdAt: '2026-12-05T19:00:00Z',
    updatedAt: '2026-12-06T08:40:00Z',
  },
  {
    id: 'vid_eafc_trivela_cut',
    ownerId: 'local_workspace',
    title: 'EA Sports FC 26 90th Minute Trivela — Controller Cam Cut',
    scriptId: 'scr_eafc_last_minute',
    scriptTitle: 'EA Sports FC 26 Pro Open: 90th Minute Trivela & High-Press Defense',
    gameCategory: 'Console',
    gameTitle: 'EA Sports FC 26',
    platform: 'Instagram Reel',
    durationSeconds: 15,
    videoFileName: 'EAFC26_Trivela_Winner_15s_Reel.mp4',
    thumbnailUrl: ASSET_IMAGES.consoleShowdown,
    caption:
      '90th minute composure! ⚽ देखिए हमारे Console Pro ने qualifier में किस तरह Trivela finish से मैच अपने नाम किया।',
    hashtags: '#EASportsFC26 #ConsoleEsports #IndianGaming #FIFAIndia #EsportsIndia #HindiGaming',
    productionStatus: 'Editing',
    editorName: 'Neha Sharma',
    createdAt: '2026-12-06T08:45:00Z',
    updatedAt: '2026-12-06T09:15:00Z',
  },
];

export const INITIAL_CALENDAR_POSTS: CalendarPostRecord[] = [
  {
    id: 'post_bgmi_reel_01',
    ownerId: 'local_workspace',
    title: 'BGMI Erangel Bridge 1v3 Tactical Reel',
    videoId: 'vid_bgmi_bridge_cut',
    platform: 'Instagram Reel',
    gameCategory: 'Mobile',
    gameTitle: 'BGMI',
    scheduledDate: '2026-12-06',
    scheduledTime: '19:30',
    caption:
      'Erangel bridge block तोड़ने का असली तरीका! 🔥 देखिए हमारे IGL ने किस तरह high-pressure lobby में 1v3 clutch निकाल कर chicken dinner secure किया। अपनी squad को tag करो!',
    hashtags:
      '#BGMI #IndianEsports #BGMIIndia #BGMIClutch #MobileEsports #HindiGaming #EsportsIndia',
    publishStatus: 'Queued',
    createdAt: '2026-12-06T07:45:00Z',
    updatedAt: '2026-12-06T07:45:00Z',
  },
  {
    id: 'post_val_shorts_02',
    ownerId: 'local_workspace',
    title: 'Valorant Ascent 2v4 Retake Utility Shorts',
    videoId: 'vid_val_ascent_cut',
    platform: 'YouTube Shorts',
    gameCategory: 'PC',
    gameTitle: 'Valorant',
    scheduledDate: '2026-12-07',
    scheduledTime: '18:00',
    caption:
      'Ascent A-Site पर 2v4 retake का textbook execution! 🎯 क्या आपकी Valorant five-stack भी ऐसी utility sync रखती है? नीचे comment करके बताओ।',
    hashtags:
      '#ValorantIndia #ValorantSouthAsia #IndianEsports #PCEsports #ValorantShorts #HindiEsports',
    publishStatus: 'Queued',
    createdAt: '2026-12-06T08:50:00Z',
    updatedAt: '2026-12-06T08:50:00Z',
  },
  {
    id: 'post_eafc_reel_03',
    ownerId: 'local_workspace',
    title: 'EA Sports FC 26 90th Minute Trivela Qualifier Drop',
    videoId: 'vid_eafc_trivela_cut',
    platform: 'Instagram Reel',
    gameCategory: 'Console',
    gameTitle: 'EA Sports FC 26',
    scheduledDate: '2026-12-08',
    scheduledTime: '20:30',
    caption:
      '90th minute composure! ⚽ देखिए हमारे Console Pro ने qualifier में किस तरह Trivela finish से मैच अपने नाम किया।',
    hashtags: '#EASportsFC26 #ConsoleEsports #IndianGaming #FIFAIndia #EsportsIndia #HindiGaming',
    publishStatus: 'Draft',
    createdAt: '2026-12-06T09:20:00Z',
    updatedAt: '2026-12-06T09:20:00Z',
  },
  {
    id: 'post_bgmi_roster_intro',
    ownerId: 'local_workspace',
    title: 'Official BGMI & Valorant Split Roster Announcement',
    videoId: 'vid_bgmi_bridge_cut',
    platform: 'Instagram Reel',
    gameCategory: 'Mobile',
    gameTitle: 'BGMI',
    scheduledDate: '2026-12-04',
    scheduledTime: '18:00',
    caption:
      'हमारी नई Indian Esports लाइनअप तैयार है! Mobile, PC और Console तीनों मोर्चों पर अब होगी असली टक्कर।',
    hashtags: '#IndianEsports #BGMI #ValorantIndia #RosterReveal #HindiGaming',
    publishStatus: 'Published',
    createdAt: '2026-12-04T12:00:00Z',
    updatedAt: '2026-12-04T18:00:00Z',
  },
];

// Official Verified Indian Esports Ecosystem Hubs & Factual Reference Topics (No invented stats)
export const VERIFIED_INDIAN_ESPORTS_TOPICS: VerifiedNewsTopic[] = [
  {
    id: 'news_krafton_india',
    title: 'Krafton India Esports Official BGIS & BMPS Circuit Framework',
    gameCategory: 'Mobile',
    gameTitle: 'BGMI',
    sourceName: 'Krafton India Esports Official Portal',
    sourceUrl: 'https://esports.battlegroundsmobileindia.com',
    publishedDate: '2026-11-18',
    factualSummary:
      'Official tournament hub for Battlegrounds Mobile India Series (BGIS) and Battlegrounds Mobile Pro Series (BMPS), covering open-for-all qualifiers, rulebooks, and verified Indian pro roster slots.',
    hindiContentAngle:
      'BGIS open qualifiers में नई underdog squads कैसे register और तैयारी करें — 45s Hindi explainer reel.',
  },
  {
    id: 'news_valorant_sa',
    title: 'Valorant Challengers South Asia &NODWIN Gaming PC Circuit',
    gameCategory: 'PC',
    gameTitle: 'Valorant',
    sourceName: 'NODWIN Gaming & Riot Games South Asia',
    sourceUrl: 'https://nodwingaming.com',
    publishedDate: '2026-11-24',
    factualSummary:
      'Official South Asia competitive calendar and qualifier structure for Valorant Challengers South Asia, connecting Indian PC rosters to the VCT Pacific Ascension pathway.',
    hindiContentAngle:
      'VCT Ascension pathway क्या है और Indian Valorant teams के लिए हर split क्यों ज़रूरी है — 60s Hindi YouTube Short.',
  },
  {
    id: 'news_skyesports_cs2',
    title: 'Skyesports Counter-Strike 2 & Multi-Title Indian LAN Events',
    gameCategory: 'PC',
    gameTitle: 'Counter-Strike 2',
    sourceName: 'Skyesports Official Website',
    sourceUrl: 'https://skyesports.in',
    publishedDate: '2026-11-29',
    factualSummary:
      'Coverage of grassroots and international Counter-Strike 2 qualifiers and LAN broadcasts hosted across Indian cities by Skyesports.',
    hindiContentAngle:
      'Counter-Strike 2 के Indian qualifiers में eco round discipline और utility meta पर 30s Hindi tactical breakdown.',
  },
  {
    id: 'news_esfi_console',
    title: 'Electronic Sports Federation of India (ESFI) Console & National Selections',
    gameCategory: 'Console',
    gameTitle: 'EA Sports FC 26 / Tekken 8',
    sourceName: 'Electronic Sports Federation of India (ESFI)',
    sourceUrl: 'https://esfi.in',
    publishedDate: '2026-12-01',
    factualSummary:
      'National esports federation updates on Indian athlete selections across console fighting games (Tekken) and football simulation titles for international multi-sport events.',
    hindiContentAngle:
      'Tekken 8 और EA Sports FC में India को international मंच पर represent करने का पूरा qualification process — 45s Hindi Reel.',
  },
];

export const INITIAL_ACTIVITIES: ActivityItem[] = [
  {
    id: 'act_1',
    type: 'video',
    title: 'Approved Final Cut: BGMI Erangel Bridge 1v3 Clutch',
    detail: 'Aarav Kulkarni marked BGMI_Erangel_Bridge_Clutch_30s_9x16.mp4 as Approved',
    timestamp: 'Today · 07:30 IST',
  },
  {
    id: 'act_2',
    type: 'calendar',
    title: 'Queued Instagram Reel for 19:30 IST Slot',
    detail: 'BGMI Erangel Bridge 1v3 Tactical Reel added to evening publishing window',
    timestamp: 'Today · 07:45 IST',
  },
  {
    id: 'act_3',
    type: 'script',
    title: 'Generated 15s Hindi Script for EA Sports FC 26',
    detail: 'Conversational Hindi hook & voiceover saved for 90th Minute Trivela clip',
    timestamp: 'Today · 08:30 IST',
  },
  {
    id: 'act_4',
    type: 'video',
    title: 'Uploaded Vertical Edit v2 for Valorant Ascent Retake',
    detail: 'Vikramjit Sen moved VAL_Ascent_Retake_45s_Shorts.mp4 to Ready for Review',
    timestamp: 'Today · 08:40 IST',
  },
];
