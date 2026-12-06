import React, { useState, useEffect, useRef } from 'react';
import {
  Film,
  Upload,
  Trash2,
  Music,
  Image as ImageIcon,
  Play,
  Square,
  Download,
  Volume2,
  Sparkles,
  CheckCircle2,
  Loader2,
  AlertCircle,
  HardDrive,
  Send,
  Copy,
  Check,
  Smartphone,
} from 'lucide-react';
import {
  ScriptRecord,
  buildKineticSubtitleChunks,
  getActiveSubtitleChunkAtTime,
  formatTelegramReelCaption,
  SubtitleChunk,
} from '../utils/esportsDomain';
import {
  VaultMediaItem,
  listVaultAssets,
  saveVaultAsset,
  deleteVaultAsset,
  formatBytes,
} from '../lib/mediaVault';
import { TelegramSessionConfig } from './PublishingAnalyticsModule';

export interface AutopilotRenderRequest {
  scriptId: string;
  autoSendToTelegram: boolean;
  requestId: number;
}

interface ReelVideoComposerProps {
  scripts: ScriptRecord[];
  selectedScriptId: string;
  onSelectScriptId: (id: string) => void;
  scriptAudioMap: Record<string, string>;
  onStoreScriptAudio: (scriptId: string, audioDataUrl: string) => void;
  telegramSessionConfig: TelegramSessionConfig;
  autopilotRenderRequest?: AutopilotRenderRequest | null;
  onAutopilotRenderConsumed?: () => void;
  onReelExportedToWorkspace: (params: {
    script: ScriptRecord;
    fileName: string;
    extension: 'mp4' | 'webm';
    durationSec: number;
  }) => Promise<void>;
}

const CANVAS_W = 1080;
const CANVAS_H = 1920;
const TARGET_FPS = 30;

function pickSupportedRecorderMime(): {
  mimeType: string;
  extension: 'mp4' | 'webm';
} {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', extension: 'webm' };
  }
  const mp4Candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a',
    'video/mp4',
  ];
  for (const candidate of mp4Candidates) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return { mimeType: candidate, extension: 'mp4' };
    }
  }
  const webmCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  for (const candidate of webmCandidates) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return { mimeType: candidate, extension: 'webm' };
    }
  }
  return { mimeType: '', extension: 'webm' };
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const testLine = current ? `${current} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) {
        break;
      }
    } else {
      current = testLine;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export function ReelVideoComposer({
  scripts,
  selectedScriptId,
  onSelectScriptId,
  scriptAudioMap,
  onStoreScriptAudio,
  telegramSessionConfig,
  autopilotRenderRequest,
  onAutopilotRenderConsumed,
  onReelExportedToWorkspace,
}: ReelVideoComposerProps) {
  // Vault Assets State
  const [vaultItems, setVaultItems] = useState<VaultMediaItem[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string>('cyber_fallback');
  const [vaultNotice, setVaultNotice] = useState<string | null>(null);
  const [musicVolumePct, setMusicVolumePct] = useState<number>(15);

  // Audio Synthesis / Render State
  const [isSynthesizingTts, setIsSynthesizingTts] = useState<boolean>(false);
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [renderProgressPct, setRenderProgressPct] = useState<number>(0);
  const [renderStatusText, setRenderStatusText] = useState<string>('');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [renderedVideoUrl, setRenderedVideoUrl] = useState<string | null>(null);
  const [renderedVideoBlob, setRenderedVideoBlob] = useState<Blob | null>(null);
  const [renderedFileName, setRenderedFileName] = useState<string>('');
  const [renderedExtension, setRenderedExtension] = useState<'mp4' | 'webm'>('mp4');

  // Telegram Dispatch & Clipboard State
  const [autoSendToTelegram, setAutoSendToTelegram] = useState<boolean>(false);
  const [isSendingToTelegram, setIsSendingToTelegram] = useState<boolean>(false);
  const [telegramDispatchStatus, setTelegramDispatchStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [copiedCaption, setCopiedCaption] = useState<boolean>(false);

  // Canvas & Hidden Media Element Refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgVideoRef = useRef<HTMLVideoElement | null>(null);
  const logoImageRef = useRef<HTMLImageElement | null>(null);
  const activeAbortRef = useRef<(() => void) | null>(null);
  const consumedRequestIdRef = useRef<number | null>(null);

  const activeScript =
    scripts.find((s) => s.id === selectedScriptId) || scripts[0] || null;
  const activeAudioDataUrl = activeScript
    ? scriptAudioMap[activeScript.id] || null
    : null;

  const gameplayClips = vaultItems.filter((i) => i.kind === 'gameplay');
  const musicTrack = vaultItems.find((i) => i.kind === 'music') || null;
  const logoItem = vaultItems.find((i) => i.kind === 'logo') || null;

  // Load Vault items from IndexedDB on mount
  useEffect(() => {
    refreshVault();
    return () => {
      if (activeAbortRef.current) {
        activeAbortRef.current();
      }
    };
  }, []);

  async function refreshVault() {
    const items = await listVaultAssets();
    setVaultItems(items);
    const clips = items.filter((i) => i.kind === 'gameplay');
    if (clips.length > 0 && selectedClipId === 'cyber_fallback') {
      setSelectedClipId(clips[0].id);
    }
  }

  // Sync hidden <video> element when selected gameplay clip changes
  useEffect(() => {
    const clip = gameplayClips.find((c) => c.id === selectedClipId);
    const vidEl = bgVideoRef.current;
    if (!vidEl) return;

    if (!clip) {
      vidEl.removeAttribute('src');
      vidEl.load();
      return;
    }

    const url = URL.createObjectURL(clip.blob);
    vidEl.src = url;
    vidEl.muted = true;
    vidEl.loop = true;
    vidEl.playsInline = true;
    vidEl.play().catch(() => {
      // Autoplay might wait until render trigger
    });

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [selectedClipId, vaultItems.length]);

  // Sync optional R9VE logo image when uploaded
  useEffect(() => {
    if (!logoItem) {
      logoImageRef.current = null;
      return;
    }
    const url = URL.createObjectURL(logoItem.blob);
    const img = new Image();
    img.onload = () => {
      logoImageRef.current = img;
    };
    img.src = url;
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [logoItem?.id, logoItem?.createdAt]);

  // Draw idle preview frame onto the 1080x1920 canvas whenever script or vault selection changes
  useEffect(() => {
    if (isRendering) return;
    const canvas = canvasRef.current;
    if (!canvas || !activeScript) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previewChunks = buildKineticSubtitleChunks(
      activeScript.voiceover,
      activeScript.durationSeconds,
      4
    );
    drawReelFrame({
      ctx,
      script: activeScript,
      chunks: previewChunks,
      elapsedSec: 1.2,
      totalDurationSec: activeScript.durationSeconds,
      frequencyBins: null,
    });
  }, [
    activeScript?.id,
    activeScript?.title,
    activeScript?.hook,
    activeScript?.voiceover,
    selectedClipId,
    logoItem?.id,
    isRendering,
  ]);

  function drawReelFrame(params: {
    ctx: CanvasRenderingContext2D;
    script: ScriptRecord;
    chunks: SubtitleChunk[];
    elapsedSec: number;
    totalDurationSec: number;
    frequencyBins: Uint8Array | null;
  }) {
    const { ctx, script, chunks, elapsedSec, totalDurationSec, frequencyBins } = params;

    ctx.save();
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // 1. Background Layer: Center-Cropped 9:16 Gameplay Video OR Animated R9VE Cyber Grid Fallback
    const vidEl = bgVideoRef.current;
    const hasGameplayVideo =
      selectedClipId !== 'cyber_fallback' &&
      vidEl &&
      vidEl.readyState >= 2 &&
      vidEl.videoWidth > 0 &&
      vidEl.videoHeight > 0;

    if (hasGameplayVideo && vidEl) {
      const vw = vidEl.videoWidth;
      const vh = vidEl.videoHeight;
      const targetRatio = CANVAS_W / CANVAS_H;
      const videoRatio = vw / vh;

      let sx = 0;
      let sy = 0;
      let sw = vw;
      let sh = vh;

      if (videoRatio > targetRatio) {
        sw = vh * targetRatio;
        sx = (vw - sw) / 2;
      } else {
        sh = vw / targetRatio;
        sy = (vh - sh) / 2;
      }

      ctx.drawImage(vidEl, sx, sy, sw, sh, 0, 0, CANVAS_W, CANVAS_H);
    } else {
      // Animated Dark R9VE Cyber Gradient Grid Fallback
      const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      bgGrad.addColorStop(0, '#050811');
      bgGrad.addColorStop(0.45, '#0B1326');
      bgGrad.addColorStop(0.8, '#091020');
      bgGrad.addColorStop(1, '#04060C');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Animated radial tactical glow
      const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 2.5);
      const radGrad = ctx.createRadialGradient(
        CANVAS_W / 2,
        CANVAS_H * 0.48,
        40,
        CANVAS_W / 2,
        CANVAS_H * 0.48,
        620
      );
      radGrad.addColorStop(0, `rgba(0, 112, 243, ${0.22 + pulse * 0.1})`);
      radGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.06)');
      radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = radGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Cyber perspective grid lines
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 2;
      const gridSpacing = 90;
      const offset = (elapsedSec * 65) % gridSpacing;

      for (let x = 0; x <= CANVAS_W; x += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_H);
        ctx.stroke();
      }
      for (let y = offset; y <= CANVAS_H; y += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_W, y);
        ctx.stroke();
      }

      // Center R9VE Tactical Radar Ring
      ctx.save();
      ctx.translate(CANVAS_W / 2, CANVAS_H * 0.47);
      ctx.strokeStyle = 'rgba(0, 112, 243, 0.28)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 240 + pulse * 18, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 330, elapsedSec * 0.8, elapsedSec * 0.8 + Math.PI * 1.35);
      ctx.stroke();

      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.font = '800 130px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('[R9] R9VE', 0, 0);
      ctx.restore();
    }

    // 2. Dark Gradient Vignette for Readability
    const vignette = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    vignette.addColorStop(0, 'rgba(4, 7, 14, 0.88)');
    vignette.addColorStop(0.24, 'rgba(4, 7, 14, 0.35)');
    vignette.addColorStop(0.55, 'rgba(4, 7, 14, 0.42)');
    vignette.addColorStop(0.82, 'rgba(4, 7, 14, 0.82)');
    vignette.addColorStop(1, 'rgba(3, 5, 10, 0.95)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // 3. Top Esports Broadcast Overlay (Logo / [R9] Badge + BREAKING // {GAME} + Hook Headline Bar)
    const topMarginX = 64;
    const topMarginY = 88;

    // R9VE Logo or Styled "[R9] R9VE" Badge
    if (logoImageRef.current) {
      ctx.save();
      ctx.fillStyle = 'rgba(11, 15, 25, 0.85)';
      ctx.strokeStyle = '#0070F3';
      ctx.lineWidth = 3;
      ctx.fillRect(topMarginX, topMarginY, 150, 74);
      ctx.strokeRect(topMarginX, topMarginY, 150, 74);
      ctx.drawImage(logoImageRef.current, topMarginX + 12, topMarginY + 8, 126, 58);
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = '#0070F3';
      ctx.fillRect(topMarginX, topMarginY, 210, 68);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 38px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('[R9] R9VE', topMarginX + 105, topMarginY + 35);
      ctx.restore();
    }

    // "BREAKING // {GAME}" Broadcast Tag
    const badgeOffsetX = logoImageRef.current ? topMarginX + 168 : topMarginX + 226;
    const gameTagText = `BREAKING // ${script.gameTitle.toUpperCase()} · ${script.gameCategory.toUpperCase()}`;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.lineWidth = 2;
    const tagBoxW = CANVAS_W - badgeOffsetX - topMarginX;
    ctx.fillRect(badgeOffsetX, topMarginY, tagBoxW, 68);
    ctx.strokeRect(badgeOffsetX, topMarginY, tagBoxW, 68);

    // Live indicator dot
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(badgeOffsetX + 28, topMarginY + 34, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#38BDF8';
    ctx.font = '700 30px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(gameTagText, badgeOffsetX + 48, topMarginY + 35, tagBoxW - 64);
    ctx.restore();

    // Bold Hook Headline Bar
    const hookBoxY = topMarginY + 88;
    ctx.save();
    ctx.font = '700 42px "Barlow Condensed", "Noto Sans Devanagari", sans-serif';
    const hookLines = wrapCanvasText(ctx, script.hook, CANVAS_W - topMarginX * 2 - 56, 3);
    const hookBoxH = Math.max(120, hookLines.length * 54 + 40);

    ctx.fillStyle = 'rgba(11, 16, 28, 0.88)';
    ctx.fillRect(topMarginX, hookBoxY, CANVAS_W - topMarginX * 2, hookBoxH);

    // Electric blue left accent bar
    ctx.fillStyle = '#0070F3';
    ctx.fillRect(topMarginX, hookBoxY, 12, hookBoxH);

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    hookLines.forEach((line, idx) => {
      ctx.fillText(line, topMarginX + 32, hookBoxY + 22 + idx * 54);
    });
    ctx.restore();

    // 4. Audio Frequency Visualizer Bars (above kinetic subtitles)
    const vizBaseY = 1170;
    const barCount = 28;
    const barW = 16;
    const barGap = 10;
    const totalVizW = barCount * barW + (barCount - 1) * barGap;
    const startVizX = (CANVAS_W - totalVizW) / 2;

    ctx.save();
    for (let i = 0; i < barCount; i++) {
      let norm = 0.25 + 0.2 * Math.sin(elapsedSec * 7 + i * 0.45);
      if (frequencyBins && frequencyBins.length > 0) {
        const binVal = frequencyBins[i % frequencyBins.length] || 0;
        norm = Math.max(0.12, binVal / 255);
      }
      const bh = Math.round(norm * 72);
      const bx = startVizX + i * (barW + barGap);
      ctx.fillStyle = i % 2 === 0 ? '#0070F3' : '#38BDF8';
      ctx.fillRect(bx, vizBaseY - bh, barW, bh);
    }
    ctx.restore();

    // 5. Kinetic Gaming Subtitles in Lower-Middle Safe Zone (y = 1230..1500)
    const activeSub = getActiveSubtitleChunkAtTime(chunks, elapsedSec);
    if (activeSub) {
      const { chunk, activeWordIndex } = activeSub;
      const subCenterY = 1340;

      ctx.save();
      ctx.font = '800 68px "Barlow Condensed", "Noto Sans Devanagari", sans-serif';
      ctx.textBaseline = 'middle';

      // Measure word widths to center the 3-4 word line
      const spaceW = ctx.measureText(' ').width * 1.25;
      const wordWidths = chunk.words.map((w) => ctx.measureText(w).width);
      const totalLineW =
        wordWidths.reduce((acc, w) => acc + w, 0) +
        Math.max(0, chunk.words.length - 1) * spaceW;

      // Dark backing plate behind active subtitle chunk
      const padX = 42;
      const padY = 28;
      const plateW = Math.min(CANVAS_W - 80, totalLineW + padX * 2);
      const plateX = (CANVAS_W - plateW) / 2;
      ctx.fillStyle = 'rgba(5, 8, 16, 0.84)';
      ctx.strokeStyle = 'rgba(0, 112, 243, 0.65)';
      ctx.lineWidth = 3;
      ctx.fillRect(plateX, subCenterY - 58 - padY / 2, plateW, 116 + padY);
      ctx.strokeRect(plateX, subCenterY - 58 - padY / 2, plateW, 116 + padY);

      // Render each word with dark outline + active word highlight
      let cursorX = (CANVAS_W - totalLineW) / 2;
      chunk.words.forEach((word, wIdx) => {
        const isCurrentWord = wIdx === activeWordIndex;
        const ww = wordWidths[wIdx];

        if (isCurrentWord) {
          // Highlight pill behind active word
          ctx.fillStyle = 'rgba(0, 112, 243, 0.38)';
          ctx.fillRect(cursorX - 8, subCenterY - 44, ww + 16, 88);
        }

        ctx.textAlign = 'left';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 12;
        ctx.strokeStyle = '#03050A';
        ctx.strokeText(word, cursorX, subCenterY);

        ctx.fillStyle = isCurrentWord ? '#38BDF8' : '#FFFFFF';
        ctx.fillText(word, cursorX, subCenterY);

        cursorX += ww + spaceW;
      });
      ctx.restore();
    }

    // 6. Final 2-Second Outro Banner ("FOLLOW R9VE [R9]")
    const timeRemaining = totalDurationSec - elapsedSec;
    if (timeRemaining <= 2.0) {
      const outroY = 1560;
      ctx.save();
      ctx.fillStyle = '#0070F3';
      ctx.fillRect(64, outroY, CANVAS_W - 128, 176);

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 4;
      ctx.strokeRect(64, outroY, CANVAS_W - 128, 176);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 66px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FOLLOW R9VE [R9]', CANVAS_W / 2, outroY + 66);

      ctx.fillStyle = '#E0F2FE';
      ctx.font = '700 30px "Barlow Condensed", sans-serif';
      ctx.fillText(
        'DAILY HINGLISH ESPORTS REELS · BGMI · VALORANT · CS2',
        CANVAS_W / 2,
        outroY + 130
      );
      ctx.restore();
    } else {
      // Subtle lower watermark bar during main reel
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(64, 1680, CANVAS_W - 128, 64);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 26px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`R9VE [R9] OFFICIAL · ${script.platform.toUpperCase()}`, 92, 1712);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#38BDF8';
      ctx.fillText(
        `${elapsedSec.toFixed(1)}s / ${totalDurationSec.toFixed(1)}s`,
        CANVAS_W - 92,
        1712
      );
      ctx.restore();
    }

    ctx.restore();
  }

  // Vault File Upload Handlers
  async function handleUploadVaultFile(
    kind: 'gameplay' | 'music' | 'logo',
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setVaultNotice(null);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const saved = await saveVaultAsset({ kind, file });
        if (kind === 'gameplay') {
          setSelectedClipId(saved.id);
        }
      }
      await refreshVault();
      setVaultNotice(
        `Saved ${
          kind === 'gameplay'
            ? 'gameplay clip(s)'
            : kind === 'music'
            ? 'background music track'
            : 'R9VE logo'
        } to local IndexedDB Media Vault.`
      );
    } catch (err: unknown) {
      setRenderError(
        err instanceof Error ? err.message : 'Failed to store asset in IndexedDB.'
      );
    } finally {
      e.target.value = '';
    }
  }

  async function handleRemoveVaultItem(item: VaultMediaItem) {
    await deleteVaultAsset(item.id);
    if (selectedClipId === item.id) {
      setSelectedClipId('cyber_fallback');
    }
    await refreshVault();
  }

  // Generate Hinglish WAV Voiceover on-demand inside Video Composer if not cached yet
  async function handleSynthesizeVoiceoverForScript(): Promise<string | null> {
    if (!activeScript) return null;
    setIsSynthesizingTts(true);
    setRenderError(null);
    try {
      const response = await fetch('/api/audio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voiceover: activeScript.voiceover,
          voiceName: 'Fenrir',
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.audioDataUrl) {
        throw new Error(data.error || 'Gemini 3.8 TTS synthesis failed.');
      }
      onStoreScriptAudio(activeScript.id, data.audioDataUrl);
      return data.audioDataUrl as string;
    } catch (err: unknown) {
      setRenderError(
        err instanceof Error
          ? err.message
          : 'Could not synthesize Gemini TTS voiceover. Rendering will use procedural broadcast audio fallback.'
      );
      return null;
    } finally {
      setIsSynthesizingTts(false);
    }
  }

  async function dispatchVideoBlobToTelegram(
    blob: Blob,
    fileName: string,
    scr: ScriptRecord
  ) {
    setIsSendingToTelegram(true);
    setTelegramDispatchStatus(null);
    try {
      const formattedCaption = formatTelegramReelCaption({
        title: scr.title,
        caption: scr.caption,
        hashtags: scr.hashtags,
      });

      const form = new FormData();
      form.append('video', blob, fileName);
      form.append('title', scr.title);
      form.append('caption', formattedCaption);
      form.append('hashtags', scr.hashtags);
      if (telegramSessionConfig.botToken.trim()) {
        form.append('botToken', telegramSessionConfig.botToken.trim());
      }
      if (telegramSessionConfig.chatId.trim()) {
        form.append('chatId', telegramSessionConfig.chatId.trim());
      }

      const res = await fetch('/api/publishing/telegram', {
        method: 'POST',
        body: form,
      });
      const data = await res.json();
      if (!res.ok || !data.delivered) {
        setTelegramDispatchStatus({
          ok: false,
          message:
            data.error ||
            'Could not deliver Reel to Telegram. Configure TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID in Secrets or Publishing Manager.',
        });
      } else {
        setTelegramDispatchStatus({
          ok: true,
          message: `Delivered 9:16 R9VE Reel (${fileName}) + Hinglish caption to your Telegram! (Message ID #${
            data.messageId || 'OK'
          })`,
        });
      }
    } catch (err: unknown) {
      setTelegramDispatchStatus({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Network error while uploading Reel to Telegram.',
      });
    } finally {
      setIsSendingToTelegram(false);
    }
  }

  function handleCopyCaptionAndHashtags() {
    if (!activeScript) return;
    const bundle = formatTelegramReelCaption({
      title: activeScript.title,
      caption: activeScript.caption,
      hashtags: activeScript.hashtags,
    });
    navigator.clipboard?.writeText(bundle);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2000);
  }

  // Trigger automatic 9:16 render when Full Autopilot hands off a newly drafted script
  useEffect(() => {
    if (
      autopilotRenderRequest &&
      consumedRequestIdRef.current !== autopilotRenderRequest.requestId &&
      activeScript &&
      activeScript.id === autopilotRenderRequest.scriptId &&
      !isRendering
    ) {
      consumedRequestIdRef.current = autopilotRenderRequest.requestId;
      setAutoSendToTelegram(autopilotRenderRequest.autoSendToTelegram);
      if (onAutopilotRenderConsumed) {
        onAutopilotRenderConsumed();
      }
      handleStartReelRender(autopilotRenderRequest.autoSendToTelegram);
    }
  }, [autopilotRenderRequest, activeScript?.id, isRendering]);

  // Core 9:16 1080x1920 @ 30fps HTML5 Canvas + Web Audio API + MediaRecorder Composer
  async function handleStartReelRender(forceAutoTelegram?: boolean) {
    if (!activeScript || isRendering) return;
    const shouldAutoTelegram =
      typeof forceAutoTelegram === 'boolean' ? forceAutoTelegram : autoSendToTelegram;
    setRenderError(null);
    setRenderedVideoUrl(null);
    setRenderedVideoBlob(null);
    setTelegramDispatchStatus(null);
    setRenderProgressPct(0);

    // Ensure we have WAV audio or synthesize it first (with procedural fallback if offline)
    let wavDataUrl = activeAudioDataUrl;
    if (!wavDataUrl) {
      setRenderStatusText('Synthesizing Hinglish WAV voiceover via Gemini 3.8 TTS...');
      wavDataUrl = await handleSynthesizeVoiceoverForScript();
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsRendering(true);
    setRenderStatusText('Initializing Web Audio API mixer & 1080x1920 30fps canvas stream...');

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const audioCtx = new AudioCtx();
    await audioCtx.resume();

    const destNode = audioCtx.createMediaStreamDestination();
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 64;
    const frequencyBins = new Uint8Array(analyser.frequencyBinCount);

    // 1. Decode Hinglish Voiceover WAV (or build procedural broadcast buffer fallback)
    let voiceBuffer: AudioBuffer;
    if (wavDataUrl) {
      try {
        const res = await fetch(wavDataUrl);
        const arrBuf = await res.arrayBuffer();
        voiceBuffer = await audioCtx.decodeAudioData(arrBuf.slice(0));
      } catch {
        voiceBuffer = createFallbackBroadcastBuffer(audioCtx, 4.0);
      }
    } else {
      voiceBuffer = createFallbackBroadcastBuffer(audioCtx, 4.0);
    }

    const totalDurationSec = Number(Math.max(2.5, voiceBuffer.duration).toFixed(2));
    const subtitleChunks = buildKineticSubtitleChunks(
      activeScript.voiceover,
      totalDurationSec,
      4
    );

    // Connect Voiceover at 100% volume
    const voiceSource = audioCtx.createBufferSource();
    voiceSource.buffer = voiceBuffer;
    const voiceGain = audioCtx.createGain();
    voiceGain.gain.value = 1.0;
    voiceSource.connect(voiceGain);
    voiceGain.connect(analyser);
    voiceGain.connect(destNode);

    // 2. Connect Optional Background Music Track looped at user-configured volume (~15%)
    let bgmSource: AudioBufferSourceNode | null = null;
    if (musicTrack) {
      try {
        const bgmArr = await musicTrack.blob.arrayBuffer();
        const bgmBuf = await audioCtx.decodeAudioData(bgmArr.slice(0));
        bgmSource = audioCtx.createBufferSource();
        bgmSource.buffer = bgmBuf;
        bgmSource.loop = true;
        const bgmGain = audioCtx.createGain();
        bgmGain.gain.value = Math.max(0, Math.min(1, musicVolumePct / 100));
        bgmSource.connect(bgmGain);
        bgmGain.connect(destNode);
      } catch {
        // Ignore invalid music file format
      }
    }

    // 3. Ensure background gameplay clip is playing & looping if selected
    const vidEl = bgVideoRef.current;
    if (selectedClipId !== 'cyber_fallback' && vidEl) {
      try {
        vidEl.currentTime = 0;
        vidEl.loop = true;
        await vidEl.play();
      } catch {
        // Fallback to cyber grid if video cannot play
      }
    }

    // 4. Combine Canvas 30fps Video Track + WebAudio Destination Audio Track into MediaStream
    const canvasStream = canvas.captureStream(TARGET_FPS);
    const combinedTracks: MediaStreamTrack[] = [
      ...canvasStream.getVideoTracks(),
      ...destNode.stream.getAudioTracks(),
    ];
    const combinedStream = new MediaStream(combinedTracks);

    const { mimeType, extension } = pickSupportedRecorderMime();
    const recordedChunks: BlobPart[] = [];
    const recorder = mimeType
      ? new MediaRecorder(combinedStream, {
          mimeType,
          videoBitsPerSecond: 6_000_000,
        })
      : new MediaRecorder(combinedStream);

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        recordedChunks.push(ev.data);
      }
    };

    const startTimePerf = performance.now();
    let frameTimerId: number | null = null;
    let stopped = false;

    const cleanupRender = () => {
      if (stopped) return;
      stopped = true;
      if (frameTimerId !== null) {
        window.clearInterval(frameTimerId);
      }
      try {
        voiceSource.stop();
      } catch {
        // already stopped
      }
      if (bgmSource) {
        try {
          bgmSource.stop();
        } catch {
          // already stopped
        }
      }
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      audioCtx.close().catch(() => {});
    };

    activeAbortRef.current = () => {
      cleanupRender();
      setIsRendering(false);
      setRenderStatusText('Render cancelled.');
    };

    recorder.onstop = async () => {
      const finalBlob = new Blob(recordedChunks, {
        type: mimeType || (extension === 'mp4' ? 'video/mp4' : 'video/webm'),
      });
      const videoUrl = URL.createObjectURL(finalBlob);
      const cleanGame = activeScript.gameTitle.replace(/[^a-zA-Z0-9_-]/g, '_');
      const outFileName = `R9VE_${cleanGame}_9x16_Reel_${Math.round(
        totalDurationSec
      )}s.${extension}`;

      setRenderedVideoUrl(videoUrl);
      setRenderedVideoBlob(finalBlob);
      setRenderedFileName(outFileName);
      setRenderedExtension(extension);
      setRenderProgressPct(100);
      setIsRendering(false);
      setRenderStatusText(
        `Rendered 1080x1920 30fps R9VE Reel (${outFileName}) & synced to Video Production inventory!`
      );

      await onReelExportedToWorkspace({
        script: activeScript,
        fileName: outFileName,
        extension,
        durationSec: Math.round(totalDurationSec),
      });

      if (shouldAutoTelegram) {
        await dispatchVideoBlobToTelegram(finalBlob, outFileName, activeScript);
      }
    };

    // Start recording & audio sources
    recorder.start(200);
    voiceSource.start(0);
    if (bgmSource) {
      bgmSource.start(0);
    }

    setRenderStatusText(
      `Rendering 1080x1920 @ 30fps (${extension.toUpperCase()}) with kinetic Hinglish subtitles...`
    );

    // 30fps render loop using interval so it progresses reliably even in background/headless tabs
    frameTimerId = window.setInterval(() => {
      if (stopped) return;
      const elapsedSec = (performance.now() - startTimePerf) / 1000;
      const clampedElapsed = Math.min(totalDurationSec, elapsedSec);
      const pct = Math.min(99, Math.round((clampedElapsed / totalDurationSec) * 100));
      setRenderProgressPct(pct);

      analyser.getByteFrequencyData(frequencyBins);

      drawReelFrame({
        ctx,
        script: activeScript,
        chunks: subtitleChunks,
        elapsedSec: clampedElapsed,
        totalDurationSec,
        frequencyBins,
      });

      if (elapsedSec >= totalDurationSec) {
        cleanupRender();
      }
    }, Math.round(1000 / TARGET_FPS));
  }

  function createFallbackBroadcastBuffer(
    audioCtx: AudioContext,
    durationSec: number
  ): AudioBuffer {
    const sampleRate = audioCtx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const env = Math.sin(Math.PI * ((t * 3.5) % 1));
      data[i] =
        0.15 *
        env *
        (Math.sin(2 * Math.PI * 190 * t) + 0.5 * Math.sin(2 * Math.PI * 310 * t));
    }
    return buffer;
  }

  return (
    <div className="space-y-6">
      {/* Hidden <video> element used as texture source for 1080x1920 Canvas */}
      <video ref={bgVideoRef} className="hidden" muted loop playsInline />

      {/* Section 1: FREE LOCAL ASSET VAULT (IndexedDB) */}
      <section
        aria-label="Free Local Asset Vault (IndexedDB)"
        className="bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#38BDF8] font-medium">
              <HardDrive className="w-3.5 h-3.5" />
              <span>100% Free Local Browser Persistence · Zero Cloud Storage Cost</span>
            </div>
            <h2 className="text-xl font-bold tracking-wide text-white mt-0.5">
              R9VE [R9] Local Asset Vault (IndexedDB)
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Upload reusable gameplay clips (.mp4/.webm), a background music track (.mp3/.wav),
              and an optional R9VE logo (.png). Assets persist locally across browser refreshes.
            </p>
          </div>

          <span
            data-testid="vault-asset-count"
            className="text-xs font-mono tabular-nums text-slate-300 bg-[#080B11] border border-slate-800 px-3 py-1.5 rounded-md shrink-0"
          >
            {vaultItems.length} Vault Assets Saved
          </span>
        </div>

        {vaultNotice && (
          <div className="p-2.5 bg-emerald-950/30 border border-emerald-800/50 rounded text-xs text-emerald-300">
            {vaultNotice}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Slot 1: Gameplay Clips (.mp4 / .webm) */}
          <div className="bg-[#080B11] border border-slate-800/90 rounded-lg p-4 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Film className="w-3.5 h-3.5 text-[#38BDF8]" />
                  Gameplay Clips (.mp4 / .webm)
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {gameplayClips.length} Clips
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Center-cropped to 9:16 (1080x1920) &amp; auto-looped to match voiceover duration.
              </p>

              {gameplayClips.length === 0 ? (
                <div className="p-2.5 bg-[#0F1420] border border-slate-800/80 rounded text-xs text-slate-300">
                  No clip uploaded — using <strong className="text-[#38BDF8]">Animated R9VE Cyber Grid</strong> fallback.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                  {gameplayClips.map((clip) => (
                    <div
                      key={clip.id}
                      className={`flex items-center justify-between gap-2 p-2 rounded border text-xs ${
                        selectedClipId === clip.id
                          ? 'bg-[#0070F3]/20 border-[#0070F3] text-white'
                          : 'bg-[#0F1420] border-slate-800 text-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedClipId(clip.id)}
                        className="truncate text-left flex-1 font-medium"
                      >
                        {clip.name} ({formatBytes(clip.sizeBytes)})
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove gameplay clip ${clip.name}`}
                        onClick={() => handleRemoveVaultItem(clip)}
                        className="text-slate-400 hover:text-red-400 p-1 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <label className="inline-flex items-center justify-center gap-1.5 w-full px-3 py-2 text-xs font-semibold text-white bg-[#141C2B] hover:bg-slate-800 border border-slate-700 rounded-md cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>Upload Gameplay Clip(s)</span>
              <input
                type="file"
                accept="video/mp4,video/webm,video/*"
                multiple
                onChange={(e) => handleUploadVaultFile('gameplay', e)}
                className="hidden"
              />
            </label>
          </div>

          {/* Slot 2: Background Music Track (.mp3 / .wav) */}
          <div className="bg-[#080B11] border border-slate-800/90 rounded-lg p-4 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Music className="w-3.5 h-3.5 text-[#38BDF8]" />
                  Background Music (.mp3 / .wav)
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  Mix: {musicVolumePct}%
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Mixed via Web Audio API under your 100% Hinglish WAV voiceover.
              </p>

              {musicTrack ? (
                <div className="flex items-center justify-between gap-2 p-2.5 bg-[#0F1420] border border-emerald-700/50 rounded text-xs text-emerald-300">
                  <span className="truncate font-medium">
                    {musicTrack.name} ({formatBytes(musicTrack.sizeBytes)})
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove background music ${musicTrack.name}`}
                    onClick={() => handleRemoveVaultItem(musicTrack)}
                    className="text-slate-400 hover:text-red-400 p-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="p-2.5 bg-[#0F1420] border border-slate-800/80 rounded text-xs text-slate-400">
                  Optional — upload any beat or hype track to mix at {musicVolumePct}% volume.
                </div>
              )}

              <div className="pt-1">
                <label
                  htmlFor="bgm-volume-slider"
                  className="flex items-center justify-between text-xs text-slate-300 mb-1"
                >
                  <span>Background Music Volume</span>
                  <span className="font-mono tabular-nums text-[#38BDF8]">
                    {musicVolumePct}%
                  </span>
                </label>
                <input
                  id="bgm-volume-slider"
                  type="range"
                  min={0}
                  max={50}
                  value={musicVolumePct}
                  onChange={(e) => setMusicVolumePct(Number(e.target.value))}
                  className="w-full accent-[#0070F3]"
                />
              </div>
            </div>

            <label className="inline-flex items-center justify-center gap-1.5 w-full px-3 py-2 text-xs font-semibold text-white bg-[#141C2B] hover:bg-slate-800 border border-slate-700 rounded-md cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>{musicTrack ? 'Replace Music Track' : 'Upload Music Track'}</span>
              <input
                type="file"
                accept="audio/mpeg,audio/wav,audio/*"
                onChange={(e) => handleUploadVaultFile('music', e)}
                className="hidden"
              />
            </label>
          </div>

          {/* Slot 3: Optional R9VE Logo (.png) */}
          <div className="bg-[#080B11] border border-slate-800/90 rounded-lg p-4 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                  <ImageIcon className="w-3.5 h-3.5 text-[#38BDF8]" />
                  Optional R9VE Clan Logo (.png)
                </span>
                <span className="text-xs font-mono text-slate-400">
                  {logoItem ? 'Custom PNG' : '[R9] Badge'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Rendered in the top esports broadcast overlay next to BREAKING // GAME.
              </p>

              {logoItem ? (
                <div className="flex items-center justify-between gap-2 p-2.5 bg-[#0F1420] border border-emerald-700/50 rounded text-xs text-emerald-300">
                  <span className="truncate font-medium">
                    {logoItem.name} ({formatBytes(logoItem.sizeBytes)})
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove R9VE logo ${logoItem.name}`}
                    onClick={() => handleRemoveVaultItem(logoItem)}
                    className="text-slate-400 hover:text-red-400 p-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="p-2.5 bg-[#0F1420] border border-slate-800/80 rounded text-xs text-slate-300">
                  Using built-in <strong className="text-[#38BDF8]">[R9] R9VE</strong> electric blue broadcast badge.
                </div>
              )}
            </div>

            <label className="inline-flex items-center justify-center gap-1.5 w-full px-3 py-2 text-xs font-semibold text-white bg-[#141C2B] hover:bg-slate-800 border border-slate-700 rounded-md cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>{logoItem ? 'Replace R9VE Logo' : 'Upload R9VE Logo (.png)'}</span>
              <input
                type="file"
                accept="image/png,image/*"
                onChange={(e) => handleUploadVaultFile('logo', e)}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </section>

      {/* Section 2: AUTOMATED 9:16 REEL RENDERER (1080x1920, 30fps) */}
      <section
        aria-label="Automated 9:16 R9VE Reel Video Composer"
        className="bg-[#0F1420] border border-[#0070F3]/60 rounded-lg p-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Composer Controls & Output Player (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            <div className="border-b border-slate-800/80 pb-4">
              <div className="text-xs text-[#38BDF8] font-medium">
                1080x1920 Vertical Canvas · 30 FPS · Web Audio API Mixer · Kinetic Hinglish Subtitles
              </div>
              <h2 className="text-2xl font-bold tracking-wide text-white mt-0.5">
                Automated 9:16 R9VE [R9] Reel Video Composer
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Composes full-bleed 9:16 gameplay (or animated R9VE cyber grid), top broadcast
                overlay, 3–4 word kinetic subtitles synced to your Hinglish WAV voiceover, and the
                final 2-second &ldquo;FOLLOW R9VE [R9]&rdquo; outro banner.
              </p>
            </div>

            {/* Script & Background Source Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="composer-script-select"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  1. Select Saved R9VE Hinglish Script
                </label>
                <select
                  id="composer-script-select"
                  value={activeScript?.id || ''}
                  onChange={(e) => onSelectScriptId(e.target.value)}
                  disabled={isRendering}
                  className="w-full px-3 py-2 text-xs bg-[#080B11] border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
                >
                  {scripts.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({s.gameTitle} · {s.durationSeconds}s)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="composer-background-select"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  2. Background Visual Source (9:16)
                </label>
                <select
                  id="composer-background-select"
                  value={selectedClipId}
                  onChange={(e) => setSelectedClipId(e.target.value)}
                  disabled={isRendering}
                  className="w-full px-3 py-2 text-xs bg-[#080B11] border border-slate-700 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
                >
                  <option value="cyber_fallback">
                    Animated Dark R9VE [R9] Cyber Gradient Grid (Built-In Fallback)
                  </option>
                  {gameplayClips.map((c) => (
                    <option key={c.id} value={c.id}>
                      Vault Gameplay: {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Voiceover Audio Readiness Card */}
            {activeScript && (
              <div className="p-4 bg-[#080B11] border border-slate-800 rounded-lg space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <Volume2 className="w-4 h-4 text-[#38BDF8]" />
                    <span className="font-semibold text-white">
                      3. Hinglish WAV Voiceover Track:
                    </span>
                    {activeAudioDataUrl ? (
                      <span className="text-emerald-400 font-medium">
                        Ready &amp; Pre-Loaded
                      </span>
                    ) : (
                      <span className="text-amber-400 font-medium">
                        Will Auto-Synthesize via Gemini 3.8 TTS on Render
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleSynthesizeVoiceoverForScript}
                    disabled={isSynthesizingTts || isRendering}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200 bg-[#141C2B] hover:bg-slate-800 border border-slate-700 rounded-md transition-colors whitespace-nowrap"
                  >
                    {isSynthesizingTts ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#38BDF8]" />
                        Synthesizing WAV...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
                        {activeAudioDataUrl
                          ? 'Re-Synthesize Hinglish WAV'
                          : 'Synthesize Hinglish WAV Now'}
                      </>
                    )}
                  </button>
                </div>

                {activeAudioDataUrl && (
                  <audio
                    controls
                    src={activeAudioDataUrl}
                    className="h-8 w-full max-w-md"
                  />
                )}

                <p className="text-xs text-slate-400 line-clamp-2">
                  <strong className="text-slate-300">Kinetic Subtitles Preview:</strong>{' '}
                  {activeScript.voiceover}
                </p>
              </div>
            )}

            {/* Primary Render Trigger, Auto-Send to Telegram Toggle, & Live Progress Bar */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#080B11] border border-slate-800 rounded-lg">
                <label className="inline-flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoSendToTelegram}
                    onChange={(e) => setAutoSendToTelegram(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#0070F3]"
                  />
                  <span className="font-medium">
                    Auto-Send to Telegram when render finishes
                  </span>
                </label>
                <span className="text-xs font-mono text-slate-400">
                  1080×1920 · 30 FPS · H.264 MP4 / WebM
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!isRendering ? (
                  <button
                    type="button"
                    onClick={() => handleStartReelRender()}
                    disabled={!activeScript || isSynthesizingTts}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Render 9:16 R9VE Reel (1080x1920 · 30fps)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => activeAbortRef.current?.()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 rounded-md transition-colors whitespace-nowrap"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    Stop Rendering
                  </button>
                )}

                {activeScript && (
                  <button
                    type="button"
                    onClick={handleCopyCaptionAndHashtags}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-200 bg-[#141C2B] hover:bg-slate-800 border border-slate-700 rounded-md transition-colors whitespace-nowrap"
                  >
                    {copiedCaption ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Copied Caption &amp; Hashtags!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#38BDF8]" />
                        Copy Caption &amp; Hashtags
                      </>
                    )}
                  </button>
                )}
              </div>

              {(isRendering || renderProgressPct > 0) && (
                <div className="p-3.5 bg-[#080B11] border border-slate-800 rounded-lg space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200 font-medium">
                      {renderStatusText || 'Rendering 9:16 Reel...'}
                    </span>
                    <span
                      data-testid="reel-render-progress"
                      className="font-mono tabular-nums font-bold text-[#38BDF8]"
                    >
                      {renderProgressPct}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-[#0070F3] to-[#38BDF8] transition-all duration-150"
                      style={{ width: `${renderProgressPct}%` }}
                    />
                  </div>
                </div>
              )}

              {renderError && (
                <div
                  role="alert"
                  className="p-3 bg-red-950/40 border border-red-800/60 rounded-md flex items-start gap-2 text-xs text-red-300"
                >
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{renderError}</span>
                </div>
              )}
            </div>

            {/* Inline Rendered Reel Video Player + Download Reel + Send to My Telegram + Copy Caption */}
            {renderedVideoUrl && (
              <div className="p-4 bg-emerald-950/20 border border-emerald-700/60 rounded-lg space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      9:16 R9VE Reel Render Complete ({renderedFileName})
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={renderedVideoUrl}
                      download={renderedFileName}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Reel (.{renderedExtension})
                    </a>

                    {renderedVideoBlob && activeScript && (
                      <button
                        type="button"
                        disabled={isSendingToTelegram}
                        onClick={() =>
                          dispatchVideoBlobToTelegram(
                            renderedVideoBlob,
                            renderedFileName,
                            activeScript
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
                      >
                        {isSendingToTelegram ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Uploading to Telegram...
                          </>
                        ) : (
                          <>
                            <Smartphone className="w-3.5 h-3.5" />
                            Send to My Telegram 📱
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleCopyCaptionAndHashtags}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-[#141C2B] hover:bg-slate-800 border border-slate-700 rounded-md transition-colors whitespace-nowrap"
                    >
                      {copiedCaption ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#38BDF8]" />
                          Copy Caption &amp; Hashtags
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {telegramDispatchStatus && (
                  <div
                    role="status"
                    className={`p-2.5 rounded border text-xs flex items-center gap-2 ${
                      telegramDispatchStatus.ok
                        ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-200'
                        : 'bg-amber-950/40 border-amber-700/60 text-amber-200'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5 shrink-0" />
                    <span>{telegramDispatchStatus.message}</span>
                  </div>
                )}

                <video
                  controls
                  src={renderedVideoUrl}
                  className="w-full max-w-xs mx-auto rounded-lg border border-slate-700 aspect-[9/16] bg-black"
                />
              </div>
            )}
          </div>

          {/* Right Column: Live 9:16 Phone Canvas Preview (5 cols) */}
          <div className="lg:col-span-5 flex flex-col items-center space-y-2.5">
            <div className="w-full flex items-center justify-between text-xs text-slate-400 px-1">
              <span className="font-semibold text-slate-200">
                Live 9:16 Broadcast Canvas Preview
              </span>
              <span className="font-mono tabular-nums text-[#38BDF8]">
                1080 × 1920 px
              </span>
            </div>

            <div className="relative w-full max-w-[300px] aspect-[9/16] rounded-2xl p-2 bg-[#05070C] border-2 border-slate-700/90 shadow-2xl overflow-hidden">
              <canvas
                ref={canvasRef}
                width={CANVAS_W}
                height={CANVAS_H}
                data-testid="r9ve-reel-canvas"
                className="w-full h-full rounded-xl object-contain bg-[#050811]"
              />
            </div>

            <p className="text-xs text-slate-400 text-center max-w-xs">
              Real-time HTML5 &lt;canvas&gt; stream captured at 30 FPS with synced kinetic
              Hinglish subtitles &amp; R9VE [R9] outro banner.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
