import React, { useState } from 'react';
import {
  Zap,
  Loader2,
  CheckCircle2,
  Volume2,
  Download,
  ArrowUpRight,
  AlertCircle,
} from 'lucide-react';
import {
  GameCategory,
  DurationFormat,
  ScriptRecord,
} from '../utils/esportsDomain';

export type AutoDraftStep =
  | 'idle'
  | 'searching_news'
  | 'writing_script'
  | 'generating_voiceover'
  | 'ready'
  | 'error';

export interface AutoDraftOutput {
  scriptId: string;
  script: Omit<ScriptRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
  audioDataUrl: string;
  headline: string;
}

interface R9veAutoDraftPanelProps {
  onSaveScript: (
    scriptData: Omit<ScriptRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<string>;
  onStoreScriptAudio?: (scriptId: string, audioDataUrl: string) => void;
  onOpenInScriptEditor: (output: AutoDraftOutput) => void;
  onSendToReelRenderer?: (output: AutoDraftOutput) => void;
  onTriggerFullAutopilotRender?: (output: AutoDraftOutput) => void;
}

const COMPETITIVE_GAMES: {
  label: string;
  gameTitle: string;
  category: GameCategory;
}[] = [
  { label: 'All Competitive Games', gameTitle: 'Global Esports', category: 'PC' },
  { label: 'BGMI', gameTitle: 'BGMI', category: 'Mobile' },
  { label: 'Valorant', gameTitle: 'Valorant', category: 'PC' },
  { label: 'CS2', gameTitle: 'CS2', category: 'PC' },
  { label: 'Free Fire', gameTitle: 'Free Fire', category: 'Mobile' },
  { label: 'Dota 2', gameTitle: 'Dota 2', category: 'PC' },
  { label: 'Global Esports', gameTitle: 'Global Esports', category: 'PC' },
];

export function R9veAutoDraftPanel({
  onSaveScript,
  onStoreScriptAudio,
  onOpenInScriptEditor,
  onSendToReelRenderer,
  onTriggerFullAutopilotRender,
}: R9veAutoDraftPanelProps) {
  const [selectedGameLabel, setSelectedGameLabel] = useState<string>(
    'All Competitive Games'
  );
  const [durationSeconds, setDurationSeconds] = useState<DurationFormat>(30);
  const [fullAutopilotEnabled, setFullAutopilotEnabled] = useState<boolean>(false);
  const [step, setStep] = useState<AutoDraftStep>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<AutoDraftOutput | null>(null);

  async function handleRunAutoDraft() {
    setErrorMessage(null);
    setResult(null);

    const gameMeta =
      COMPETITIVE_GAMES.find((g) => g.label === selectedGameLabel) ||
      COMPETITIVE_GAMES[0];

    try {
      // Step A: Search today's biggest trending esports story via Google Search Grounding
      setStep('searching_news');
      const newsRes = await fetch('/api/news/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: gameMeta.category,
          gameFocus: selectedGameLabel,
          customQuery: `Biggest trending breaking news, LAN tournament update, or pro scene storyline in ${selectedGameLabel}`,
        }),
      });
      const newsData = await newsRes.json();
      if (!newsRes.ok) {
        throw new Error(newsData.error || 'News search step failed.');
      }

      const breakingTopic =
        newsData.topHeadline ||
        `${gameMeta.gameTitle} Pro Scene Breaking Update & LAN Storyline`;

      // Step B: Feed top breaking story into R9VE [R9] Viral Hinglish Script Generator
      setStep('writing_script');
      const scriptRes = await fetch('/api/scripts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: breakingTopic,
          gameCategory: gameMeta.category,
          gameTitle:
            selectedGameLabel === 'All Competitive Games'
              ? 'BGMI / Valorant'
              : gameMeta.gameTitle,
          platform: 'Instagram Reel',
          durationSeconds,
          angle: 'Breaking Esports News & R9VE Pro Scene Hype',
        }),
      });
      const scriptData = await scriptRes.json();
      if (!scriptRes.ok || !scriptData.script) {
        throw new Error(scriptData.error || 'R9VE Hinglish script generation failed.');
      }

      const generatedScript: Omit<
        ScriptRecord,
        'id' | 'ownerId' | 'createdAt' | 'updatedAt'
      > = scriptData.script;

      // Step C: Save the script to the workspace and capture its scriptId
      const savedScriptId = await onSaveScript(generatedScript);

      // Step D: Generate ready-to-play Hinglish WAV Voiceover via Gemini 3.8 TTS
      setStep('generating_voiceover');
      const audioRes = await fetch('/api/audio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voiceover: generatedScript.voiceover,
          voiceName: 'Fenrir',
        }),
      });
      const audioData = await audioRes.json();
      if (!audioRes.ok || !audioData.audioDataUrl) {
        throw new Error(
          audioData.error || 'Gemini TTS Hinglish voiceover generation failed.'
        );
      }

      if (onStoreScriptAudio) {
        onStoreScriptAudio(savedScriptId, audioData.audioDataUrl);
      }

      const finalOutput: AutoDraftOutput = {
        scriptId: savedScriptId,
        script: generatedScript,
        audioDataUrl: audioData.audioDataUrl,
        headline: breakingTopic,
      };

      setResult(finalOutput);
      setStep('ready');

      if (fullAutopilotEnabled && onTriggerFullAutopilotRender) {
        onTriggerFullAutopilotRender(finalOutput);
      }
    } catch (err: unknown) {
      setStep('error');
      setErrorMessage(
        err instanceof Error
          ? err.message
          : '1-Click R9VE Auto-Draft pipeline encountered an error.'
      );
    }
  }

  const isRunning =
    step === 'searching_news' ||
    step === 'writing_script' ||
    step === 'generating_voiceover';

  const PIPELINE_STEPS: { id: AutoDraftStep; label: string }[] = [
    { id: 'searching_news', label: '1. Searching News' },
    { id: 'writing_script', label: '2. Writing R9VE Script' },
    { id: 'generating_voiceover', label: '3. Generating Voiceover' },
    {
      id: 'ready',
      label: fullAutopilotEnabled
        ? '4. Auto-Render & Telegram!'
        : '4. Ready!',
    },
  ];

  function getStepState(targetStep: AutoDraftStep): 'pending' | 'active' | 'done' {
    const order: AutoDraftStep[] = [
      'searching_news',
      'writing_script',
      'generating_voiceover',
      'ready',
    ];
    if (step === 'idle' || step === 'error') return 'pending';
    if (step === 'ready') return 'done';
    const currentIdx = order.indexOf(step);
    const targetIdx = order.indexOf(targetStep);
    if (targetIdx < currentIdx) return 'done';
    if (targetIdx === currentIdx) return 'active';
    return 'pending';
  }

  return (
    <section
      aria-label="1-Click R9VE Auto-Draft Pipeline"
      className="bg-[#0F1420] border border-[#0070F3]/60 rounded-lg p-5 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#38BDF8] font-medium">
            <span>[R9] Automated Content Engine</span>
            <span aria-hidden="true">·</span>
            <span>Trending News → Viral Hinglish Script → Gemini 3.8 TTS WAV → 9:16 Reel</span>
          </div>
          <h2 className="text-xl font-bold tracking-wide text-white">
            1-Click R9VE Auto-Draft Pipeline
          </h2>
          <p className="text-xs text-slate-300">
            Finds today&apos;s biggest trending esports story, writes a punchy R9VE [R9] Hinglish
            Reel script, saves it to your workspace, and synthesizes a downloadable WAV voiceover.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            aria-label="Select competitive game for Auto-Draft"
            value={selectedGameLabel}
            onChange={(e) => setSelectedGameLabel(e.target.value)}
            disabled={isRunning}
            className="px-3 py-2 text-xs font-medium bg-[#080B11] border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
          >
            {COMPETITIVE_GAMES.map((g) => (
              <option key={g.label} value={g.label}>
                {g.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Select Reel duration for Auto-Draft"
            value={durationSeconds}
            onChange={(e) =>
              setDurationSeconds(Number(e.target.value) as DurationFormat)
            }
            disabled={isRunning}
            className="px-3 py-2 text-xs font-mono tabular-nums bg-[#080B11] border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
          >
            <option value={30}>30s Reel</option>
            <option value={45}>45s Reel</option>
          </select>

          <button
            type="button"
            onClick={handleRunAutoDraft}
            disabled={isRunning}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Running Auto-Draft...
              </>
            ) : (
              <>
                <Zap className="w-3.5 h-3.5" />
                {fullAutopilotEnabled
                  ? '1-Click R9VE Full Autopilot'
                  : '1-Click R9VE Auto-Draft'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Full Autopilot Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#080B11] border border-slate-800 rounded-md">
        <label className="inline-flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={fullAutopilotEnabled}
            onChange={(e) => setFullAutopilotEnabled(e.target.checked)}
            disabled={isRunning}
            className="w-4 h-4 rounded accent-[#0070F3]"
          />
          <span className="font-semibold text-white">
            Full Autopilot (Auto-Render Video + Auto-Send to Telegram)
          </span>
        </label>
        <span className="text-xs text-slate-400">
          Automatically opens 9:16 Reel Composer, renders 1080×1920 video, and dispatches to Telegram
        </span>
      </div>

      {/* Live Step-by-Step Progress Indicator */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800/80">
        {PIPELINE_STEPS.map((s) => {
          const st = getStepState(s.id);
          return (
            <div
              key={s.id}
              className={`px-3 py-2 rounded border text-xs font-medium flex items-center justify-between ${
                st === 'active'
                  ? 'bg-[#0070F3]/20 border-[#0070F3] text-white'
                  : st === 'done'
                  ? 'bg-emerald-950/30 border-emerald-700/60 text-emerald-300'
                  : 'bg-[#080B11] border-slate-800/80 text-slate-400'
              }`}
            >
              <span className="truncate">{s.label}</span>
              {st === 'active' && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#38BDF8] shrink-0" />
              )}
              {st === 'done' && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              )}
            </div>
          );
        })}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="p-3 bg-red-950/40 border border-red-800/60 rounded-md flex items-start gap-2.5 text-xs text-red-300"
        >
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Auto-Draft Result & Inline Audio Player */}
      {result && step === 'ready' && (
        <div className="pt-3 border-t border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs text-emerald-400 font-medium">
                Auto-Draft Complete · Saved to R9VE Script Library
              </div>
              <h3 className="text-base font-bold text-white mt-0.5">
                {result.script.title}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onSendToReelRenderer && (
                <button
                  type="button"
                  onClick={() => onSendToReelRenderer(result)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] rounded-md transition-colors whitespace-nowrap"
                >
                  <span>Send to Reel Renderer →</span>
                </button>
              )}
              <a
                href={result.audioDataUrl}
                download={`${result.script.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.wav`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download WAV
              </a>
              <button
                type="button"
                onClick={() => onOpenInScriptEditor(result)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200 bg-[#141C2B] hover:bg-slate-800 border border-slate-700 rounded-md transition-colors whitespace-nowrap"
              >
                <span>Open in Script Editor</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
            {result.script.voiceover}
          </p>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] shrink-0">
              <Volume2 className="w-4 h-4" />
              <span>R9VE Hinglish Voiceover (WAV):</span>
            </div>
            <audio
              controls
              src={result.audioDataUrl}
              className="h-9 w-full max-w-md"
            />
          </div>
        </div>
      )}
    </section>
  );
}
