import React, { useState, useEffect } from 'react';
import {
  Video,
  Upload,
  CheckCircle2,
  ArrowRight,
  Calendar,
  Trash2,
  AlertCircle,
  Plus,
} from 'lucide-react';
import {
  ScriptRecord,
  VideoAssetRecord,
  GameCategory,
  SocialPlatform,
  DurationFormat,
  ProductionStatus,
  validateVideoInput,
  advanceProductionStatus,
} from '../utils/esportsDomain';
import { ASSET_IMAGES } from '../utils/seedData';
import { ResilientImage } from './ResilientImage';
import { ReelVideoComposer, AutopilotRenderRequest } from './ReelVideoComposer';
import { TelegramSessionConfig } from './PublishingAnalyticsModule';

interface VideoProductionModuleProps {
  videos: VideoAssetRecord[];
  scripts: ScriptRecord[];
  preselectedScript?: ScriptRecord | null;
  scriptAudioMap: Record<string, string>;
  onStoreScriptAudio: (scriptId: string, audioDataUrl: string) => void;
  telegramSessionConfig: TelegramSessionConfig;
  autopilotRenderRequest?: AutopilotRenderRequest | null;
  onAutopilotRenderConsumed?: () => void;
  onSaveVideo: (
    videoData: Omit<VideoAssetRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onUpdateVideoStatus: (videoId: string, nextStatus: ProductionStatus) => Promise<void>;
  onDeleteVideo: (videoId: string) => Promise<void>;
  onScheduleVideoOnCalendar: (video: VideoAssetRecord) => void;
}

const THUMBNAIL_PRESETS = [
  {
    label: 'Mobile LAN Stage (BGMI)',
    url: ASSET_IMAGES.mobileLanStage,
  },
  {
    label: 'PC Tactical Booth (Valorant / CS2)',
    url: ASSET_IMAGES.pcTacticalArena,
  },
  {
    label: 'Console Showdown Studio (EA FC / Tekken)',
    url: ASSET_IMAGES.consoleShowdown,
  },
];

export function VideoProductionModule({
  videos,
  scripts,
  preselectedScript,
  scriptAudioMap,
  onStoreScriptAudio,
  telegramSessionConfig,
  autopilotRenderRequest,
  onAutopilotRenderConsumed,
  onSaveVideo,
  onUpdateVideoStatus,
  onDeleteVideo,
  onScheduleVideoOnCalendar,
}: VideoProductionModuleProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | ProductionStatus>('All');
  const [showForm, setShowForm] = useState<boolean>(false);

  const [title, setTitle] = useState('');
  const [scriptId, setScriptId] = useState<string>(
    preselectedScript?.id || scripts[0]?.id || 'none'
  );
  const [gameCategory, setGameCategory] = useState<GameCategory>('Mobile');
  const [gameTitle, setGameTitle] = useState('BGMI');
  const [platform, setPlatform] = useState<SocialPlatform>('Instagram Reel');
  const [durationSeconds, setDurationSeconds] = useState<DurationFormat>(30);
  const [videoFileName, setVideoFileName] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState(ASSET_IMAGES.mobileLanStage);
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [productionStatus, setProductionStatus] =
    useState<ProductionStatus>('Editing');
  const [editorName, setEditorName] = useState('Aarav Kulkarni');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedScript) {
      applyScriptAssociation(preselectedScript);
    }
  }, [preselectedScript]);

  function applyScriptAssociation(scr: ScriptRecord) {
    setScriptId(scr.id);
    setTitle(`${scr.title} — Vertical Cut`);
    setGameCategory(scr.gameCategory);
    setGameTitle(scr.gameTitle);
    setPlatform(scr.platform);
    setDurationSeconds(scr.durationSeconds);
    setCaption(scr.caption);
    setHashtags(scr.hashtags);
    setVideoFileName(
      `${scr.gameTitle.replace(/\s+/g, '_')}_${scr.durationSeconds}s_master.mp4`
    );
    if (scr.gameCategory === 'PC') {
      setThumbnailUrl(ASSET_IMAGES.pcTacticalArena);
    } else if (scr.gameCategory === 'Console') {
      setThumbnailUrl(ASSET_IMAGES.consoleShowdown);
    } else {
      setThumbnailUrl(ASSET_IMAGES.mobileLanStage);
    }
  }

  function handleScriptDropdownChange(selectedId: string) {
    setScriptId(selectedId);
    const found = scripts.find((s) => s.id === selectedId);
    if (found) {
      applyScriptAssociation(found);
    }
  }

  function handleFileInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setVideoFileName(file.name);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '));
      }
    }
  }

  async function handleReelExportedToWorkspace(params: {
    script: ScriptRecord;
    fileName: string;
    extension: 'mp4' | 'webm';
    durationSec: number;
  }) {
    const { script: scr } = params;
    const existingVideo = videos.find((v) => v.scriptId === scr.id);
    if (existingVideo) {
      await onUpdateVideoStatus(existingVideo.id, 'Approved');
      setFormSuccess(
        `Rendered 9:16 R9VE Reel (${params.fileName}) and auto-updated "${existingVideo.title}" to Approved!`
      );
      return;
    }

    const thumb =
      scr.gameCategory === 'PC'
        ? ASSET_IMAGES.pcTacticalArena
        : scr.gameCategory === 'Console'
        ? ASSET_IMAGES.consoleShowdown
        : ASSET_IMAGES.mobileLanStage;

    await onSaveVideo({
      title: `${scr.title} — 9:16 Rendered Reel`,
      scriptId: scr.id,
      scriptTitle: scr.title,
      gameCategory: scr.gameCategory,
      gameTitle: scr.gameTitle,
      platform: scr.platform,
      durationSeconds: scr.durationSeconds,
      videoFileName: params.fileName,
      thumbnailUrl: thumb,
      caption: scr.caption,
      hashtags: scr.hashtags,
      productionStatus: 'Approved',
      editorName: 'R9VE 9:16 Auto-Composer',
    });

    setFormSuccess(
      `Rendered 9:16 R9VE Reel (${params.fileName}) and saved as an Approved master in your Video Production Inventory!`
    );
  }

  async function handleCreateVideoAsset(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const linkedScript = scripts.find((s) => s.id === scriptId);
    const payload = {
      title: title.trim(),
      scriptId: scriptId || 'none',
      scriptTitle: linkedScript ? linkedScript.title : 'Standalone Video Cut',
      gameCategory,
      gameTitle: gameTitle.trim(),
      platform,
      durationSeconds,
      videoFileName: videoFileName.trim(),
      thumbnailUrl: thumbnailUrl.trim() || ASSET_IMAGES.mobileLanStage,
      caption: caption.trim() || 'Hindi esports short-form breakdown.',
      hashtags: hashtags.trim() || '#IndianEsports #HindiGaming',
      productionStatus,
      editorName: editorName.trim(),
    };

    const validation = validateVideoInput(payload);
    if (!validation.valid) {
      setFormError(validation.error || 'Please complete all required video fields.');
      return;
    }

    await onSaveVideo(payload);
    setFormSuccess(`Added "${payload.title}" to Video Production Pipeline.`);
    setTitle('');
    setVideoFileName('');
    setShowForm(false);
  }

  const filteredVideos = videos.filter(
    (v) => statusFilter === 'All' || v.productionStatus === statusFilter
  );

  return (
    <div className="space-y-6">
      {/* Header & Pipeline Filter Bar */}
      <div className="bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#38BDF8] font-medium">
              R9VE [R9] 9:16 Automated Reel Composer · Local IndexedDB Asset Vault · Production Pipeline
            </div>
            <h1 className="text-2xl font-bold tracking-wide text-white mt-0.5">
              R9VE Video Production &amp; 9:16 Reel Composer
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Store reusable gameplay clips, background music, and logos locally in IndexedDB,
              render 1080x1920 30fps Hinglish Reels directly in your browser, and manage post-production approvals.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowForm((prev) => !prev);
              setFormError(null);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#141C2B] hover:bg-slate-800 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 text-[#38BDF8]" />
            {showForm ? 'Close Manual Video Form' : 'Register External Video Cut'}
          </button>
        </div>

        {/* Interactive Production Status Filter Controls */}
        <div
          role="group"
          aria-label="Filter videos by production status"
          className="flex flex-wrap items-center gap-1 p-1 bg-[#080B11] border border-slate-800 rounded-lg"
        >
          {(
            [
              'All',
              'Scripting',
              'Voiceover Recorded',
              'Editing',
              'Ready for Review',
              'Approved',
            ] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? 'bg-[#0070F3] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {formSuccess && (
          <div className="p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-md text-xs text-emerald-300">
            {formSuccess}
          </div>
        )}
      </div>

      {/* Phase 2 & 3: Free Local Asset Vault (IndexedDB) + Automated 9:16 R9VE Reel Composer + Telegram Delivery */}
      <ReelVideoComposer
        scripts={scripts}
        selectedScriptId={scriptId !== 'none' ? scriptId : scripts[0]?.id || ''}
        onSelectScriptId={(id) => handleScriptDropdownChange(id)}
        scriptAudioMap={scriptAudioMap}
        onStoreScriptAudio={onStoreScriptAudio}
        telegramSessionConfig={telegramSessionConfig}
        autopilotRenderRequest={autopilotRenderRequest}
        onAutopilotRenderConsumed={onAutopilotRenderConsumed}
        onReelExportedToWorkspace={handleReelExportedToWorkspace}
      />

      {/* Collapsible Manual Upload & Script Association Form */}
      {showForm && (
        <form
          onSubmit={handleCreateVideoAsset}
          className="bg-[#0F1420] border border-[#0070F3]/60 rounded-lg p-6 space-y-5"
        >
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">
              Register Video Cut & Associate Hindi Script
            </h2>
            <span className="text-xs text-slate-400">
              All fields synchronize with Content Calendar
            </span>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-3 bg-red-950/40 border border-red-800/60 rounded-md flex items-center gap-2 text-xs text-red-300"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="video-script-select"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Associate with Saved Hindi Script
              </label>
              <select
                id="video-script-select"
                value={scriptId}
                onChange={(e) => handleScriptDropdownChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
              >
                <option value="none">Standalone Video (No Linked Script)</option>
                {scripts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.gameTitle} · {s.durationSeconds}s)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="video-title-input"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Video Production Title
              </label>
              <input
                id="video-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., BGMI Erangel Bridge 1v3 Clutch — Final Cut"
                className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
              />
            </div>

            <div>
              <label
                htmlFor="video-file-name"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Video Master File Name (or Select Local MP4/MOV)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="video-file-name"
                  type="text"
                  value={videoFileName}
                  onChange={(e) => setVideoFileName(e.target.value)}
                  placeholder="BGMI_Bridge_Clutch_30s_9x16.mp4"
                  className="flex-1 px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 font-mono text-xs focus:outline-none focus:border-[#0070F3]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-[#141C2B] hover:bg-slate-800 border border-slate-700 rounded-md cursor-pointer whitespace-nowrap shrink-0">
                  <Upload className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Browse File</span>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleFileInputChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="video-status-select"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Production Status
                </label>
                <select
                  id="video-status-select"
                  value={productionStatus}
                  onChange={(e) =>
                    setProductionStatus(e.target.value as ProductionStatus)
                  }
                  className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
                >
                  <option value="Scripting">Scripting</option>
                  <option value="Voiceover Recorded">Voiceover Recorded</option>
                  <option value="Editing">Editing</option>
                  <option value="Ready for Review">Ready for Review</option>
                  <option value="Approved">Approved</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="video-editor-input"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Assigned Video Editor
                </label>
                <input
                  id="video-editor-input"
                  type="text"
                  value={editorName}
                  onChange={(e) => setEditorName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="video-thumbnail-select"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Broadcast Thumbnail Preset
              </label>
              <select
                id="video-thumbnail-select"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
              >
                {THUMBNAIL_PRESETS.map((t) => (
                  <option key={t.url} value={t.url}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="video-caption-input"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Stored Hindi Social Caption
              </label>
              <input
                id="video-caption-input"
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Hindi caption for Reel / Short..."
                className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
              />
            </div>

            <div>
              <label
                htmlFor="video-hashtags-input"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Stored Hashtags
              </label>
              <input
                id="video-hashtags-input"
                type="text"
                value={hashtags}
                onChange={(e) => setHashtags(e.target.value)}
                placeholder="#IndianEsports #BGMI #HindiGaming"
                className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-[#38BDF8] font-mono text-xs focus:outline-none focus:border-[#0070F3]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium text-slate-300 bg-[#141C2B] rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] rounded-md transition-colors whitespace-nowrap"
            >
              <Video className="w-3.5 h-3.5" />
              Save Video Asset
            </button>
          </div>
        </form>
      )}

      {/* Video Production Pipeline Inventory */}
      <div className="bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
          <h2 className="text-xl font-bold tracking-wide text-white">
            Active Video Production Inventory
          </h2>
          <span
            data-testid="video-inventory-count"
            className="text-xs font-mono tabular-nums text-slate-400"
          >
            {filteredVideos.length} Video Assets
          </span>
        </div>

        {filteredVideos.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-sm text-slate-400">
              No video assets match the selected production stage.
            </p>
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0070F3] rounded-md"
            >
              Register Video Cut
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {filteredVideos.map((vid) => {
              const nextStage = advanceProductionStatus(vid.productionStatus);
              const isApproved = vid.productionStatus === 'Approved';

              return (
                <div
                  key={vid.id}
                  className="py-5 first:pt-1 last:pb-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center"
                >
                  {/* Thumbnail Preview (3 cols) */}
                  <div className="lg:col-span-3 relative rounded-md overflow-hidden border border-slate-800 aspect-video">
                    <ResilientImage
                      src={vid.thumbnailUrl}
                      alt={vid.title}
                      fallbackLabel={vid.gameTitle}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 right-2 bg-black/80 px-2 py-0.5 rounded text-xs font-mono tabular-nums text-white">
                      {vid.durationSeconds}s
                    </div>
                  </div>

                  {/* Metadata & Associated Hindi Script (6 cols) */}
                  <div className="lg:col-span-6 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="text-[#38BDF8] font-medium">
                        {vid.gameCategory}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{vid.gameTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{vid.platform}</span>
                      <span aria-hidden="true">·</span>
                      <span>Editor: {vid.editorName}</span>
                    </div>

                    <h3 className="text-base font-semibold text-white">
                      {vid.title}
                    </h3>

                    <div className="text-xs text-slate-300 font-mono">
                      File: {vid.videoFileName} · Linked Script: {vid.scriptTitle}
                    </div>

                    <p className="text-xs text-slate-300 line-clamp-2">
                      {vid.caption}
                    </p>

                    <div className="text-xs font-mono text-[#38BDF8] truncate">
                      {vid.hashtags}
                    </div>
                  </div>

                  {/* Production Status & Workflow Controls (3 cols) */}
                  <div className="lg:col-span-3 flex flex-col items-start lg:items-end justify-between gap-3">
                    <div className="text-xs">
                      <span className="text-slate-400">Stage: </span>
                      <span
                        className={`font-semibold ${
                          isApproved ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {vid.productionStatus}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!isApproved ? (
                        <button
                          type="button"
                          onClick={() => onUpdateVideoStatus(vid.id, nextStage)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] rounded-md transition-colors whitespace-nowrap"
                        >
                          <span>Advance to {nextStage}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Master Approved
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => onScheduleVideoOnCalendar(vid)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#141C2B] hover:bg-slate-800 border border-slate-700/80 rounded-md transition-colors whitespace-nowrap"
                      >
                        <Calendar className="w-3.5 h-3.5 text-[#38BDF8]" />
                        Schedule Post
                      </button>

                      <button
                        type="button"
                        aria-label={`Delete video ${vid.title}`}
                        onClick={() => onDeleteVideo(vid.id)}
                        className="p-1.5 text-slate-400 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
