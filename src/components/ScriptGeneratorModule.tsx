import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Save,
  Copy,
  Check,
  Trash2,
  Video,
  Loader2,
  AlertCircle,
  Wand2,
  Volume2,
  Download,
} from 'lucide-react';
import {
  GameCategory,
  SocialPlatform,
  DurationFormat,
  ScriptRecord,
  validateScriptInput,
  generateConversationalHindiTemplate,
} from '../utils/esportsDomain';
import { AutoDraftOutput } from './R9veAutoDraftPanel';

interface ScriptGeneratorModuleProps {
  scripts: ScriptRecord[];
  prefillTopic?: {
    topic: string;
    gameCategory: GameCategory;
    gameTitle: string;
  } | null;
  autoDraftPreload?: AutoDraftOutput | null;
  scriptAudioMap: Record<string, string>;
  onStoreScriptAudio: (scriptId: string, audioDataUrl: string) => void;
  onSaveScript: (
    scriptData: Omit<ScriptRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<string>;
  onDeleteScript: (id: string) => Promise<void>;
  onSendToVideoProduction: (script: ScriptRecord) => void;
}

const GAME_OPTIONS: Record<GameCategory, string[]> = {
  Mobile: ['BGMI', 'Free Fire', 'COD Mobile', 'Pokemon UNITE'],
  PC: ['Valorant', 'CS2', 'Dota 2', 'Global Esports', 'Apex Legends'],
  Console: ['EA Sports FC 26', 'Tekken 8', 'Street Fighter 6', 'Global Esports'],
};

const VOICE_OPTIONS = [
  { id: 'Fenrir', label: 'Fenrir — Energetic Male Caster' },
  { id: 'Puck', label: 'Puck — Fast-Paced Reels Creator' },
  { id: 'Charon', label: 'Charon — Deep Broadcast Voice' },
];

export function ScriptGeneratorModule({
  scripts,
  prefillTopic,
  autoDraftPreload,
  scriptAudioMap,
  onStoreScriptAudio,
  onSaveScript,
  onDeleteScript,
  onSendToVideoProduction,
}: ScriptGeneratorModuleProps) {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [gameCategory, setGameCategory] = useState<GameCategory>('Mobile');
  const [gameTitle, setGameTitle] = useState<string>('BGMI');
  const [platform, setPlatform] = useState<SocialPlatform>('Instagram Reel');
  const [durationSeconds, setDurationSeconds] = useState<DurationFormat>(30);
  const [angle, setAngle] = useState<string>('IGL Tactical Clutch Breakdown');
  const [topicPrompt, setTopicPrompt] = useState<string>(
    'Erangel Final Zone Rotation & 1v3 Insane Clutch'
  );

  // Editable Hinglish Script Fields
  const [title, setTitle] = useState<string>('');
  const [hook, setHook] = useState<string>('');
  const [voiceover, setVoiceover] = useState<string>('');
  const [sceneDirections, setSceneDirections] = useState<string>('');
  const [caption, setCaption] = useState<string>('');
  const [hashtags, setHashtags] = useState<string>('');

  // Gemini TTS Audio State
  const [voiceName, setVoiceName] = useState<string>('Fenrir');
  const [isGeneratingAudio, setIsGeneratingAudio] = useState<boolean>(false);
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Load initial template on first mount
  useEffect(() => {
    const initial = generateConversationalHindiTemplate({
      topic: 'Erangel Final Zone Rotation & 1v3 Insane Clutch',
      gameCategory: 'Mobile',
      gameTitle: 'BGMI',
      platform: 'Instagram Reel',
      durationSeconds: 30,
      angle: 'IGL Tactical Clutch Breakdown',
    });
    setTitle(initial.title);
    setHook(initial.hook);
    setVoiceover(initial.voiceover);
    setSceneDirections(initial.sceneDirections);
    setCaption(initial.caption);
    setHashtags(initial.hashtags);
  }, []);

  // Apply prefill from News Research when sent
  useEffect(() => {
    if (prefillTopic) {
      setGameCategory(prefillTopic.gameCategory);
      setGameTitle(prefillTopic.gameTitle);
      setTopicPrompt(prefillTopic.topic);
      const draft = generateConversationalHindiTemplate({
        topic: prefillTopic.topic,
        gameCategory: prefillTopic.gameCategory,
        gameTitle: prefillTopic.gameTitle,
        platform,
        durationSeconds,
        angle: 'Verified News Explainer',
      });
      setEditingId(undefined);
      setTitle(draft.title);
      setHook(draft.hook);
      setVoiceover(draft.voiceover);
      setSceneDirections(draft.sceneDirections);
      setCaption(draft.caption);
      setHashtags(draft.hashtags);
      setAudioDataUrl(null);
      setStatusBanner('Loaded verified news topic into R9VE [R9] Hinglish Script Editor.');
    }
  }, [prefillTopic]);

  // Apply preload from 1-Click R9VE Auto-Draft when opened
  useEffect(() => {
    if (autoDraftPreload) {
      const s = autoDraftPreload.script;
      setEditingId(undefined);
      setGameCategory(s.gameCategory);
      setGameTitle(s.gameTitle);
      setPlatform(s.platform);
      setDurationSeconds(s.durationSeconds);
      setTopicPrompt(autoDraftPreload.headline);
      setTitle(s.title);
      setHook(s.hook);
      setVoiceover(s.voiceover);
      setSceneDirections(s.sceneDirections);
      setCaption(s.caption);
      setHashtags(s.hashtags);
      setAudioDataUrl(autoDraftPreload.audioDataUrl);
      setStatusBanner(
        'Loaded 1-Click R9VE Auto-Draft script and synthesized Hinglish WAV voiceover.'
      );
    }
  }, [autoDraftPreload]);

  function handleCategoryChange(cat: GameCategory) {
    setGameCategory(cat);
    setGameTitle(GAME_OPTIONS[cat][0]);
  }

  function handleApplyTemplateDraft() {
    setFeedbackError(null);
    const draft = generateConversationalHindiTemplate({
      topic: topicPrompt,
      gameCategory,
      gameTitle,
      platform,
      durationSeconds,
      angle,
    });
    setTitle(draft.title);
    setHook(draft.hook);
    setVoiceover(draft.voiceover);
    setSceneDirections(draft.sceneDirections);
    setCaption(draft.caption);
    setHashtags(draft.hashtags);
    setStatusBanner(
      `Drafted ${durationSeconds}s R9VE [R9] Hinglish script template for ${gameTitle}.`
    );
  }

  async function handleGenerateWithGemini() {
    if (!topicPrompt.trim()) {
      setFeedbackError('Please enter a match topic or storyline brief before generating.');
      return;
    }
    setFeedbackError(null);
    setStatusBanner(null);
    setIsGenerating(true);

    try {
      const response = await fetch('/api/scripts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topicPrompt.trim(),
          gameCategory,
          gameTitle,
          platform,
          durationSeconds,
          angle,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Gemini API script generation failed.');
      }
      const s = data.script;
      setTitle(s.title);
      setHook(s.hook);
      setVoiceover(s.voiceover);
      setSceneDirections(s.sceneDirections);
      setCaption(s.caption);
      setHashtags(s.hashtags);
      setStatusBanner(
        `Generated ${durationSeconds}s R9VE [R9] viral Hinglish ${platform} script via Gemini AI.`
      );
    } catch (err: unknown) {
      setFeedbackError(
        err instanceof Error
          ? err.message
          : 'Server-side Gemini call failed. You can also use Instant Hinglish Template or edit directly.'
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleGenerateHinglishVoiceover() {
    if (!voiceover.trim()) {
      setAudioError('Please write or generate a Hinglish voiceover script first.');
      return;
    }
    setAudioError(null);
    setIsGeneratingAudio(true);

    try {
      const response = await fetch('/api/audio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voiceover: voiceover.trim(),
          voiceName,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.audioDataUrl) {
        throw new Error(data.error || 'Failed to synthesize Hinglish voiceover.');
      }
      setAudioDataUrl(data.audioDataUrl);
      const targetScriptId = editingId || autoDraftPreload?.scriptId;
      if (targetScriptId) {
        onStoreScriptAudio(targetScriptId, data.audioDataUrl);
      }
      setStatusBanner(
        `Synthesized R9VE Hinglish WAV voiceover using Gemini 3.8 TTS (${voiceName} voice).`
      );
    } catch (err: unknown) {
      setAudioError(
        err instanceof Error
          ? err.message
          : 'Unable to generate voiceover audio via Gemini TTS.'
      );
    } finally {
      setIsGeneratingAudio(false);
    }
  }

  async function handleSaveCurrentScript(e: React.FormEvent) {
    e.preventDefault();
    setFeedbackError(null);
    setStatusBanner(null);

    const payload = {
      title: title.trim(),
      gameCategory,
      gameTitle: gameTitle.trim(),
      platform,
      durationSeconds,
      hook: hook.trim(),
      voiceover: voiceover.trim(),
      sceneDirections: sceneDirections.trim(),
      caption: caption.trim(),
      hashtags: hashtags.trim(),
    };

    const validation = validateScriptInput(payload);
    if (!validation.valid) {
      setFeedbackError(validation.error || 'Please fill in all required script fields.');
      return;
    }

    setIsSaving(true);
    try {
      const savedId = await onSaveScript(payload, editingId);
      if (audioDataUrl && savedId) {
        onStoreScriptAudio(savedId, audioDataUrl);
      }
      setStatusBanner(
        editingId
          ? 'Updated R9VE Hinglish script in library.'
          : 'Saved new R9VE [R9] Hinglish script to library.'
      );
      setEditingId(savedId);
    } catch (err: unknown) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Failed to save script.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSendCurrentDraftToReelRenderer() {
    setFeedbackError(null);
    const payload = {
      title: title.trim() || `[R9] ${gameTitle} Reel Script`,
      gameCategory,
      gameTitle: gameTitle.trim() || 'BGMI',
      platform,
      durationSeconds,
      hook: hook.trim(),
      voiceover: voiceover.trim(),
      sceneDirections: sceneDirections.trim(),
      caption: caption.trim(),
      hashtags: hashtags.trim(),
    };

    const validation = validateScriptInput(payload);
    if (!validation.valid) {
      setFeedbackError(validation.error || 'Please complete all script fields first.');
      return;
    }

    const existingId = editingId || autoDraftPreload?.scriptId;
    const savedId = await onSaveScript(payload, existingId);
    if (audioDataUrl) {
      onStoreScriptAudio(savedId, audioDataUrl);
    }

    const now = new Date().toISOString();
    onSendToVideoProduction({
      id: savedId,
      ownerId: 'local_workspace',
      ...payload,
      createdAt: now,
      updatedAt: now,
    });
  }

  function handleLoadScriptForEdit(scr: ScriptRecord) {
    setEditingId(scr.id);
    setGameCategory(scr.gameCategory);
    setGameTitle(scr.gameTitle);
    setPlatform(scr.platform);
    setDurationSeconds(scr.durationSeconds);
    setTitle(scr.title);
    setHook(scr.hook);
    setVoiceover(scr.voiceover);
    setSceneDirections(scr.sceneDirections);
    setCaption(scr.caption);
    setHashtags(scr.hashtags);
    setAudioDataUrl(scriptAudioMap[scr.id] || null);
    setFeedbackError(null);
    setStatusBanner(`Editing saved R9VE script: "${scr.title}"`);
  }

  function handleCopyScript(scr: ScriptRecord) {
    const text = `${scr.title}\n[${scr.platform} · ${scr.durationSeconds}s · ${scr.gameTitle}]\n\nHOOK:\n${scr.hook}\n\nHINGLISH VOICEOVER:\n${scr.voiceover}\n\nSCENE DIRECTIONS:\n${scr.sceneDirections}\n\nCAPTION:\n${scr.caption}\n\n${scr.hashtags}`;
    navigator.clipboard?.writeText(text);
    setCopiedId(scr.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: R9VE [R9] AI Hinglish Script & TTS Voiceover Studio (7 cols) */}
      <div className="lg:col-span-7 bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-5">
        <div className="border-b border-slate-800/80 pb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-[#38BDF8] font-medium">
              R9VE [R9] Viral Hinglish Engine · Gemini 3.8 TTS WAV Voiceover
            </div>
            <h1 className="text-2xl font-bold tracking-wide text-white mt-0.5">
              R9VE AI Hinglish Script & Voiceover Generator
            </h1>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(undefined);
                setStatusBanner('Switched to new R9VE script draft mode.');
              }}
              className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-[#141C2B] hover:bg-slate-800 rounded-md whitespace-nowrap"
            >
              + New Script Draft
            </button>
          )}
        </div>

        {/* Configuration Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="script-game-category"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Game Category
            </label>
            <select
              id="script-game-category"
              value={gameCategory}
              onChange={(e) => handleCategoryChange(e.target.value as GameCategory)}
              className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
            >
              <option value="Mobile">Mobile Esports</option>
              <option value="PC">PC Esports</option>
              <option value="Console">Console Esports</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="script-game-title"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Competitive Game Title
            </label>
            <select
              id="script-game-title"
              value={gameTitle}
              onChange={(e) => setGameTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
            >
              {GAME_OPTIONS[gameCategory].map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Target Short-Form Platform
            </label>
            <div className="flex items-center gap-1 p-1 bg-[#080B11] border border-slate-800 rounded-md">
              {(['Instagram Reel', 'YouTube Shorts'] as const).map((plat) => (
                <button
                  key={plat}
                  type="button"
                  onClick={() => setPlatform(plat)}
                  className={`flex-1 py-1.5 px-3 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    platform === plat
                      ? 'bg-[#0070F3] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {plat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Duration Format
            </label>
            <div
              role="group"
              aria-label="Duration format in seconds"
              className="flex items-center gap-1 p-1 bg-[#080B11] border border-slate-800 rounded-md"
            >
              {([15, 30, 45, 60] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setDurationSeconds(sec)}
                  className={`flex-1 py-1.5 px-2 text-xs font-mono tabular-nums font-semibold rounded transition-colors whitespace-nowrap ${
                    durationSeconds === sec
                      ? 'bg-[#0070F3] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Topic & Angle Brief */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8">
            <label
              htmlFor="script-topic-prompt"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Pro Scene Storyline, Roster Leak, or Clutch Moment
            </label>
            <input
              id="script-topic-prompt"
              type="text"
              value={topicPrompt}
              onChange={(e) => setTopicPrompt(e.target.value)}
              placeholder="e.g., BGIS Final Circle IGL Smoke Wall & 1v3 Insane Upset..."
              className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
            />
          </div>
          <div className="sm:col-span-4">
            <label
              htmlFor="script-angle"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Content Angle
            </label>
            <select
              id="script-angle"
              value={angle}
              onChange={(e) => setAngle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
            >
              <option value="IGL Tactical Clutch Breakdown">Tactical Clutch</option>
              <option value="Roster Leak & Pro Scene Upset">Roster Leak / Upset</option>
              <option value="Patch Nerf & Meta Loadout Guide">Meta & Nerf Guide</option>
              <option value="Verified News Explainer">News Explainer</option>
            </select>
          </div>
        </div>

        {/* Generation Buttons */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleGenerateWithGemini}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Generating R9VE Hinglish Script...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                Generate with Gemini AI (Hinglish)
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleApplyTemplateDraft}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-200 bg-[#141C2B] hover:bg-slate-800 border border-slate-700/80 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Wand2 className="w-3.5 h-3.5 text-[#38BDF8]" />
            Draft Instant Hinglish Template ({durationSeconds}s)
          </button>
        </div>

        {feedbackError && (
          <div
            role="alert"
            className="p-3 bg-red-950/40 border border-red-800/60 rounded-md flex items-start gap-2.5 text-xs text-red-300"
          >
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{feedbackError}</span>
          </div>
        )}

        {statusBanner && (
          <div className="p-3 bg-[#0070F3]/15 border border-[#0070F3]/40 rounded-md text-xs text-[#38BDF8]">
            {statusBanner}
          </div>
        )}

        {/* Editable Script Form */}
        <form onSubmit={handleSaveCurrentScript} className="space-y-4 pt-2 border-t border-slate-800/80">
          <div>
            <label
              htmlFor="script-title-input"
              className="block text-xs font-medium text-slate-300 mb-1"
            >
              R9VE [R9] Script Production Title
            </label>
            <input
              id="script-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
            />
          </div>

          <div>
            <label
              htmlFor="script-hook-input"
              className="block text-xs font-medium text-slate-300 mb-1"
            >
              Opening Hook (0–3 Seconds · Viral Hinglish)
            </label>
            <textarea
              id="script-hook-input"
              rows={2}
              value={hook}
              onChange={(e) => setHook(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <label
                htmlFor="script-voiceover-input"
                className="block text-xs font-medium text-slate-300"
              >
                Hinglish Voiceover Script ({durationSeconds}s · Ends with R9VE Outro CTA)
              </label>
              <span className="text-xs text-slate-400">
                CTA: &ldquo;Follow R9VE for daily esports updates!&rdquo;
              </span>
            </div>
            <textarea
              id="script-voiceover-input"
              rows={5}
              value={voiceover}
              onChange={(e) => setVoiceover(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 leading-relaxed focus:outline-none focus:border-[#0070F3]"
            />
          </div>

          {/* Free AI Voiceover Studio Bar (Gemini 3.8 TTS WAV) */}
          <div className="pt-3 border-t border-slate-800/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-white">
                  Free AI Hinglish Voiceover Generator (Gemini 3.8 TTS)
                </div>
                <p className="text-xs text-slate-400">
                  Convert the voiceover script above into a broadcast-ready 24kHz WAV audio file
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Select broadcast voice"
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-[#080B11] border border-slate-700 rounded-md text-slate-200 focus:outline-none focus:border-[#0070F3]"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleGenerateHinglishVoiceover}
                  disabled={isGeneratingAudio}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {isGeneratingAudio ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Synthesizing WAV...
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      Generate Hinglish Voiceover
                    </>
                  )}
                </button>
              </div>
            </div>

            {audioError && (
              <div
                role="alert"
                className="p-2.5 bg-red-950/40 border border-red-800/60 rounded text-xs text-red-300 flex items-center gap-2"
              >
                <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                <span>{audioError}</span>
              </div>
            )}

            {audioDataUrl && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <audio
                  controls
                  src={audioDataUrl}
                  className="h-9 flex-1 max-w-md"
                />
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={audioDataUrl}
                    download={`${(title || 'R9VE_Voiceover').replace(/[^a-zA-Z0-9_-]/g, '_')}.wav`}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download WAV
                  </a>
                  <button
                    type="button"
                    onClick={handleSendCurrentDraftToReelRenderer}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Video className="w-3.5 h-3.5" />
                    Send to Reel Renderer →
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="script-scenes-input"
              className="block text-xs font-medium text-slate-300 mb-1"
            >
              Scene Directions & Visual Cues
            </label>
            <textarea
              id="script-scenes-input"
              rows={3}
              value={sceneDirections}
              onChange={(e) => setSceneDirections(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-200 font-mono text-xs leading-relaxed focus:outline-none focus:border-[#0070F3]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="script-caption-input"
                className="block text-xs font-medium text-slate-300 mb-1"
              >
                Hinglish Social Caption
              </label>
              <textarea
                id="script-caption-input"
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
              />
            </div>

            <div>
              <label
                htmlFor="script-hashtags-input"
                className="block text-xs font-medium text-slate-300 mb-1"
              >
                Hashtags
              </label>
              <textarea
                id="script-hashtags-input"
                rows={3}
                value={hashtags}
                onChange={(e) => setHashtags(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-[#38BDF8] font-mono text-xs focus:outline-none focus:border-[#0070F3]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              Target Format: {platform} · {durationSeconds} Seconds · Clan Tag: [R9]
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSendCurrentDraftToReelRenderer}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#141C2B] hover:bg-slate-800 border border-[#0070F3]/60 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Video className="w-3.5 h-3.5 text-[#38BDF8]" />
                Send to Reel Renderer →
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                {editingId ? 'Update Saved Script' : 'Save R9VE Script'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Right Column: Saved R9VE Hinglish Scripts Library (5 cols) */}
      <div className="lg:col-span-5 bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
          <div>
            <h2 className="text-xl font-bold tracking-wide text-white">
              Saved R9VE [R9] Scripts Library
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select any script to edit, synthesize WAV voiceover, or send to the 9:16 Reel Renderer
            </p>
          </div>
          <span
            data-testid="saved-scripts-count"
            className="text-xs font-mono tabular-nums text-slate-300"
          >
            {scripts.length} Scripts
          </span>
        </div>

        {scripts.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm text-slate-400">
              No saved scripts yet. Generate and save your first R9VE Hinglish script using the
              editor.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80 max-h-[780px] overflow-y-auto pr-1">
            {scripts.map((scr) => (
              <div
                key={scr.id}
                className="py-4 first:pt-1 last:pb-1 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span>
                    {scr.gameCategory} · {scr.gameTitle} · {scr.platform}
                  </span>
                  <span className="font-mono tabular-nums text-[#38BDF8]">
                    {scr.durationSeconds}s
                  </span>
                </div>

                <h3 className="text-sm font-semibold text-white">
                  {scr.title}
                </h3>

                <p className="text-xs text-slate-300 line-clamp-2">
                  <span className="text-slate-400">Hook: </span>
                  {scr.hook}
                </p>

                <p className="text-xs text-slate-400 line-clamp-2">
                  {scr.voiceover}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleLoadScriptForEdit(scr)}
                    className="px-2.5 py-1 text-xs font-medium text-slate-200 bg-[#141C2B] hover:bg-slate-800 border border-slate-700/80 rounded transition-colors whitespace-nowrap"
                  >
                    Edit & Voiceover
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendToVideoProduction(scr)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-[#0070F3] hover:bg-[#005FD1] rounded transition-colors whitespace-nowrap"
                  >
                    <Video className="w-3 h-3" />
                    Send to Reel Renderer →
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyScript(scr)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white bg-[#141C2B] rounded transition-colors whitespace-nowrap"
                  >
                    {copiedId === scr.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete script ${scr.title}`}
                    onClick={() => onDeleteScript(scr.id)}
                    className="p-1 text-slate-400 hover:text-red-400 transition-colors ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
