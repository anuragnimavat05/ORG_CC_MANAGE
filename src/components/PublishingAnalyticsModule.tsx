import React, { useState, useEffect } from 'react';
import {
  Send,
  ShieldAlert,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  BarChart3,
  Smartphone,
  Loader2,
} from 'lucide-react';
import {
  CalendarPostRecord,
  ScriptRecord,
  VideoAssetRecord,
  PublishStatus,
} from '../utils/esportsDomain';

interface IntegrationStatusResponse {
  gemini: { connected: boolean; service: string };
  telegram?: {
    connected: boolean;
    service: string;
    missingSecrets: string[];
  };
  instagram: {
    connected: boolean;
    service: string;
    missingSecrets: string[];
  };
  youtube: {
    connected: boolean;
    service: string;
    missingSecrets: string[];
  };
}

export interface TelegramSessionConfig {
  botToken: string;
  chatId: string;
}

interface PublishingAnalyticsModuleProps {
  mode: 'publishing' | 'analytics';
  posts: CalendarPostRecord[];
  scripts: ScriptRecord[];
  videos: VideoAssetRecord[];
  telegramSessionConfig: TelegramSessionConfig;
  onUpdateTelegramSessionConfig: (cfg: TelegramSessionConfig) => void;
  onUpdatePostStatus: (postId: string, newStatus: PublishStatus) => Promise<void>;
}

export function PublishingAnalyticsModule({
  mode,
  posts,
  scripts,
  videos,
  telegramSessionConfig,
  onUpdateTelegramSessionConfig,
  onUpdatePostStatus,
}: PublishingAnalyticsModuleProps) {
  const [integrationStatus, setIntegrationStatus] =
    useState<IntegrationStatusResponse | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [dispatchAlert, setDispatchAlert] = useState<{
    postId: string;
    message: string;
    isError: boolean;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isTestingTelegram, setIsTestingTelegram] = useState(false);
  const [telegramTestNotice, setTelegramTestNotice] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  async function fetchIntegrationStatus() {
    setIsLoadingStatus(true);
    try {
      const res = await fetch('/api/integrations/status');
      if (res.ok) {
        const data = await res.json();
        setIntegrationStatus(data);
      }
    } catch {
      // Keep null if offline
    } finally {
      setIsLoadingStatus(false);
    }
  }

  useEffect(() => {
    fetchIntegrationStatus();
  }, []);

  async function handleOfficialPublishAttempt(post: CalendarPostRecord) {
    setDispatchingId(post.id);
    setDispatchAlert(null);

    try {
      const response = await fetch('/api/publishing/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId: post.id,
          platform: post.platform,
          title: post.title,
          caption: post.caption,
          hashtags: post.hashtags,
        }),
      });
      const data = await response.json();

      if (!response.ok || !data.published) {
        const nextStat: PublishStatus =
          data.status === 'Awaiting API Credentials'
            ? 'Awaiting API Credentials'
            : 'Failed';
        await onUpdatePostStatus(post.id, nextStat);
        setDispatchAlert({
          postId: post.id,
          message:
            data.error ||
            'Official social media API credentials are not configured. Publishing was not simulated.',
          isError: true,
        });
      } else {
        await onUpdatePostStatus(post.id, 'Published');
        setDispatchAlert({
          postId: post.id,
          message: `Published "${post.title}" via official ${post.platform} API.`,
          isError: false,
        });
      }
    } catch (err: unknown) {
      setDispatchAlert({
        postId: post.id,
        message:
          err instanceof Error
            ? err.message
            : 'Network error while contacting publishing endpoint.',
        isError: true,
      });
    } finally {
      setDispatchingId(null);
    }
  }

  function handleCopyPublishPackage(post: CalendarPostRecord) {
    const linkedVideo = videos.find((v) => v.id === post.videoId);
    const pkg = `CAMPAIGN: ${post.title}\nPLATFORM: ${post.platform}\nSCHEDULE: ${post.scheduledDate} ${post.scheduledTime} IST\nVIDEO FILE: ${
      linkedVideo?.videoFileName || 'Standalone'
    }\n\nHINDI CAPTION:\n${post.caption}\n\nHASHTAGS:\n${post.hashtags}`;
    navigator.clipboard?.writeText(pkg);
    setCopiedId(post.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function handleTestTelegramConnection() {
    setIsTestingTelegram(true);
    setTelegramTestNotice(null);
    try {
      const response = await fetch('/api/publishing/telegram/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          botToken: telegramSessionConfig.botToken.trim() || undefined,
          chatId: telegramSessionConfig.chatId.trim() || undefined,
        }),
      });
      const data = await response.json();
      if (data.connected) {
        setTelegramTestNotice({
          ok: true,
          text: `Connected! Sent test message to Telegram chat (${data.chatLabel || 'Verified'}) · Message ID #${
            data.messageId || 'OK'
          }`,
        });
      } else {
        setTelegramTestNotice({
          ok: false,
          text:
            data.error ||
            'Could not verify Telegram Bot connection. Check TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID.',
        });
      }
    } catch (err: unknown) {
      setTelegramTestNotice({
        ok: false,
        text:
          err instanceof Error
            ? err.message
            : 'Network error testing Telegram Bot API.',
      });
    } finally {
      setIsTestingTelegram(false);
    }
  }

  if (mode === 'analytics') {
    const mobileScripts = scripts.filter((s) => s.gameCategory === 'Mobile').length;
    const pcScripts = scripts.filter((s) => s.gameCategory === 'PC').length;
    const consoleScripts = scripts.filter((s) => s.gameCategory === 'Console').length;

    const igPosts = posts.filter((p) => p.platform === 'Instagram Reel').length;
    const ytPosts = posts.filter((p) => p.platform === 'YouTube Shorts').length;
    const approvedVideosCount = videos.filter(
      (v) => v.productionStatus === 'Approved'
    ).length;

    return (
      <div className="space-y-6">
        {/* Honest Social API Telemetry Notice */}
        <div className="bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-[#38BDF8] font-medium">
                Zero Fabricated Engagement Policy · Verified Telemetry Only
              </div>
              <h1 className="text-2xl font-bold tracking-wide text-white mt-0.5">
                Channel Analytics & Production Velocity
              </h1>
              <p className="text-sm text-slate-300 mt-1">
                Remote social metrics (Views, Likes, Comments, Watch Time) appear only when official
                Instagram Graph API and YouTube Analytics API tokens are connected.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchIntegrationStatus}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#141C2B] hover:bg-slate-800 border border-slate-700/80 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingStatus ? 'animate-spin' : ''}`}
              />
              Refresh API Status
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {/* Instagram Analytics Status */}
            <div className="p-4 bg-[#080B11] border border-slate-800 rounded-md space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">
                  Instagram Reels Insights (Meta Graph API)
                </span>
                <span
                  className={
                    integrationStatus?.instagram.connected
                      ? 'text-emerald-400 font-medium'
                      : 'text-amber-400 font-medium'
                  }
                >
                  {integrationStatus?.instagram.connected
                    ? 'Connected'
                    : 'Not Connected'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {integrationStatus?.instagram.connected
                  ? 'Live Reels reach, plays, likes, and comments syncing from Instagram Business Account.'
                  : 'Views, Likes, and Comments are unavailable until INSTAGRAM_BUSINESS_ACCOUNT_ID and INSTAGRAM_ACCESS_TOKEN are configured in Settings > Secrets.'}
              </p>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-xs font-mono tabular-nums">
                <div>
                  <span className="text-slate-500 block">Views</span>
                  <span className="text-slate-300">
                    {integrationStatus?.instagram.connected ? 'Syncing' : '— (API Offline)'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Likes</span>
                  <span className="text-slate-300">
                    {integrationStatus?.instagram.connected ? 'Syncing' : '— (API Offline)'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Comments</span>
                  <span className="text-slate-300">
                    {integrationStatus?.instagram.connected ? 'Syncing' : '— (API Offline)'}
                  </span>
                </div>
              </div>
            </div>

            {/* YouTube Shorts Analytics Status */}
            <div className="p-4 bg-[#080B11] border border-slate-800 rounded-md space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">
                  YouTube Shorts Analytics (YouTube Data API v3)
                </span>
                <span
                  className={
                    integrationStatus?.youtube.connected
                      ? 'text-emerald-400 font-medium'
                      : 'text-amber-400 font-medium'
                  }
                >
                  {integrationStatus?.youtube.connected
                    ? 'Connected'
                    : 'Not Connected'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {integrationStatus?.youtube.connected
                  ? 'Live Shorts views, likes, comments, and retention syncing from YouTube Channel.'
                  : 'Views, Likes, and Engagement metrics are unavailable until YOUTUBE_CHANNEL_ID and YOUTUBE_OAUTH_ACCESS_TOKEN are configured in Settings > Secrets.'}
              </p>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-xs font-mono tabular-nums">
                <div>
                  <span className="text-slate-500 block">Views</span>
                  <span className="text-slate-300">
                    {integrationStatus?.youtube.connected ? 'Syncing' : '— (API Offline)'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Likes</span>
                  <span className="text-slate-300">
                    {integrationStatus?.youtube.connected ? 'Syncing' : '— (API Offline)'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Comments</span>
                  <span className="text-slate-300">
                    {integrationStatus?.youtube.connected ? 'Syncing' : '— (API Offline)'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Real Internal Studio Production Metrics */}
        <div className="bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
            <div>
              <h2 className="text-xl font-bold tracking-wide text-white">
                Verified Internal Studio Production Breakdown
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Live counts calculated directly from your saved Hindi scripts, video cuts, and
                calendar queue
              </p>
            </div>
            <BarChart3 className="w-5 h-5 text-[#38BDF8]" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-[#080B11] border border-slate-800 rounded-md space-y-2">
              <div className="text-xs text-slate-400">
                Hindi Scripts by Esports Category
              </div>
              <div className="space-y-1.5 pt-1 text-sm font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-300">Mobile (BGMI / Free Fire)</span>
                  <span className="text-white font-semibold">{mobileScripts}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">PC (Valorant / CS2)</span>
                  <span className="text-white font-semibold">{pcScripts}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Console (EA FC / Tekken)</span>
                  <span className="text-white font-semibold">{consoleScripts}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-[#080B11] border border-slate-800 rounded-md space-y-2">
              <div className="text-xs text-slate-400">
                Scheduled Posts by Platform
              </div>
              <div className="space-y-1.5 pt-1 text-sm font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-300">Instagram Reels</span>
                  <span className="text-[#38BDF8] font-semibold">{igPosts}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">YouTube Shorts</span>
                  <span className="text-[#38BDF8] font-semibold">{ytPosts}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Total Scheduled Drops</span>
                  <span className="text-white font-semibold">{posts.length}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-[#080B11] border border-slate-800 rounded-md space-y-2">
              <div className="text-xs text-slate-400">
                Video Post-Production Readiness
              </div>
              <div className="space-y-1.5 pt-1 text-sm font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-300">Approved Master Cuts</span>
                  <span className="text-emerald-400 font-semibold">
                    {approvedVideosCount}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">In Editing / Review</span>
                  <span className="text-amber-400 font-semibold">
                    {videos.length - approvedVideosCount}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Total Registered Videos</span>
                  <span className="text-white font-semibold">{videos.length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // mode === 'publishing'
  return (
    <div className="space-y-6">
      {/* Official Social API Connection Matrix */}
      <div className="bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#38BDF8] font-medium">
              Authentic API Integration · Never Simulates Fake Publishing
            </div>
            <h1 className="text-2xl font-bold tracking-wide text-white mt-0.5">
              Publishing Manager & Official API Queue
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Dispatch queued Hindi Reels and Shorts directly to official APIs when OAuth
              credentials are configured, or copy the ready-to-post Hindi bundle.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchIntegrationStatus}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#141C2B] hover:bg-slate-800 border border-slate-700/80 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoadingStatus ? 'animate-spin' : ''}`}
            />
            Verify API Connections
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-800/80 border-t border-slate-800/80 pt-4">
          <div className="py-2 md:py-0 md:pr-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">Gemini AI Script Engine</span>
              <span
                className={
                  integrationStatus?.gemini.connected
                    ? 'text-emerald-400 font-medium'
                    : 'text-amber-400 font-medium'
                }
              >
                {integrationStatus?.gemini.connected ? 'Connected' : 'Key Required'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Server-side Hindi script & Google Search grounding via GEMINI_API_KEY.
            </p>
          </div>

          <div className="py-2 md:py-0 md:px-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">Meta Instagram Graph API</span>
              <span
                className={
                  integrationStatus?.instagram.connected
                    ? 'text-emerald-400 font-medium'
                    : 'text-amber-400 font-medium'
                }
              >
                {integrationStatus?.instagram.connected
                  ? 'Connected'
                  : 'Credentials Not Configured'}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono">
              {integrationStatus?.instagram.connected
                ? 'Ready for live Instagram Reels container publishing.'
                : `Missing: ${
                    integrationStatus?.instagram.missingSecrets.join(', ') ||
                    'INSTAGRAM_BUSINESS_ACCOUNT_ID, INSTAGRAM_ACCESS_TOKEN'
                  }`}
            </p>
          </div>

          <div className="py-2 md:py-0 md:pl-5 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">YouTube Data API v3</span>
              <span
                className={
                  integrationStatus?.youtube.connected
                    ? 'text-emerald-400 font-medium'
                    : 'text-amber-400 font-medium'
                }
              >
                {integrationStatus?.youtube.connected
                  ? 'Connected'
                  : 'Credentials Not Configured'}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono">
              {integrationStatus?.youtube.connected
                ? 'Ready for live YouTube Shorts upload.'
                : `Missing: ${
                    integrationStatus?.youtube.missingSecrets.join(', ') ||
                    'YOUTUBE_CHANNEL_ID, YOUTUBE_OAUTH_ACCESS_TOKEN'
                  }`}
            </p>
          </div>
        </div>
      </div>

      {/* Phase 3: R9VE Telegram Phone Delivery Setup Card */}
      <section
        aria-label="R9VE Telegram Phone Delivery"
        className="bg-[#0F1420] border border-[#0070F3]/60 rounded-lg p-6 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#38BDF8] font-medium">
              <Smartphone className="w-3.5 h-3.5" />
              <span>100% Free Instant Reel Delivery · Telegram Bot API (Up to 50MB MP4/WebM)</span>
            </div>
            <h2 className="text-xl font-bold tracking-wide text-white">
              R9VE Telegram Phone Delivery
            </h2>
            <p className="text-xs text-slate-300">
              Send rendered 9:16 R9VE Reels along with formatted Hinglish captions &amp; hashtags
              straight to your phone or team Telegram channel in 1 click.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span
              className={`text-xs font-semibold px-3 py-1.5 rounded-md border ${
                integrationStatus?.telegram?.connected ||
                (telegramSessionConfig.botToken.trim() &&
                  telegramSessionConfig.chatId.trim())
                  ? 'bg-emerald-950/30 border-emerald-700/60 text-emerald-300'
                  : 'bg-[#080B11] border-slate-800 text-amber-400'
              }`}
            >
              {integrationStatus?.telegram?.connected
                ? 'Server Secrets Connected'
                : telegramSessionConfig.botToken.trim() &&
                  telegramSessionConfig.chatId.trim()
                ? 'Session Credentials Ready'
                : 'Awaiting Bot Token & Chat ID'}
            </span>

            <button
              type="button"
              onClick={handleTestTelegramConnection}
              disabled={isTestingTelegram}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
            >
              {isTestingTelegram ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Testing Bot...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Test Telegram Connection
                </>
              )}
            </button>
          </div>
        </div>

        {!integrationStatus?.telegram?.connected && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div>
              <label
                htmlFor="tg-session-bot-token"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Local-Session Telegram Bot Token (or set TELEGRAM_BOT_TOKEN in Secrets)
              </label>
              <input
                id="tg-session-bot-token"
                type="password"
                value={telegramSessionConfig.botToken}
                onChange={(e) =>
                  onUpdateTelegramSessionConfig({
                    ...telegramSessionConfig,
                    botToken: e.target.value,
                  })
                }
                placeholder="123456789:ABCdefGHIjklMNOpqrSTUvwxYZ..."
                className="w-full px-3 py-2 text-xs font-mono bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
              />
            </div>

            <div>
              <label
                htmlFor="tg-session-chat-id"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Local-Session Telegram Chat ID (or set TELEGRAM_CHAT_ID in Secrets)
              </label>
              <input
                id="tg-session-chat-id"
                type="text"
                value={telegramSessionConfig.chatId}
                onChange={(e) =>
                  onUpdateTelegramSessionConfig({
                    ...telegramSessionConfig,
                    chatId: e.target.value,
                  })
                }
                placeholder="e.g., 987654321 or @r9ve_esports"
                className="w-full px-3 py-2 text-xs font-mono bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
              />
            </div>
          </div>
        )}

        {telegramTestNotice && (
          <div
            role="status"
            className={`p-3 rounded-md border text-xs flex items-center gap-2 ${
              telegramTestNotice.ok
                ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-200'
                : 'bg-amber-950/40 border-amber-700/60 text-amber-200'
            }`}
          >
            {telegramTestNotice.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span>{telegramTestNotice.text}</span>
          </div>
        )}
      </section>

      {/* Publishing Dispatch Alert Banner */}
      {dispatchAlert && (
        <div
          role="alert"
          className={`p-4 rounded-lg border flex items-start gap-3 text-xs ${
            dispatchAlert.isError
              ? 'bg-amber-950/40 border-amber-700/70 text-amber-200'
              : 'bg-emerald-950/40 border-emerald-700/70 text-emerald-200'
          }`}
        >
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <div className="space-y-1">
            <div className="font-semibold">
              {dispatchAlert.isError
                ? 'Live API Dispatch Halted — No Simulated Publishing'
                : 'Live API Dispatch Succeeded'}
            </div>
            <p>{dispatchAlert.message}</p>
          </div>
        </div>
      )}

      {/* Publishing Queue Table */}
      <div className="bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
          <div>
            <h2 className="text-xl font-bold tracking-wide text-white">
              Publishing Queue
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Posts queued from the Content Calendar with real-time publishing status
            </p>
          </div>
          <span
            data-testid="publishing-queue-count"
            className="text-xs font-mono tabular-nums text-slate-400"
          >
            {posts.length} Total Queue Items
          </span>
        </div>

        <div className="divide-y divide-slate-800/80">
          {posts.map((post) => {
            const isPublished = post.publishStatus === 'Published';
            const isDispatching = dispatchingId === post.id;

            return (
              <div
                key={post.id}
                className="py-4 first:pt-1 last:pb-1 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="text-[#38BDF8] font-medium">{post.platform}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {post.gameCategory} / {post.gameTitle}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Slot: {post.scheduledDate} {post.scheduledTime} IST
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-white">
                    {post.title}
                  </h3>

                  <p className="text-xs text-slate-300 line-clamp-2">
                    {post.caption}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <span
                    className={`text-xs font-semibold mr-2 ${
                      isPublished
                        ? 'text-emerald-400'
                        : post.publishStatus === 'Awaiting API Credentials'
                        ? 'text-amber-400'
                        : 'text-[#38BDF8]'
                    }`}
                  >
                    Status: {post.publishStatus}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleCopyPublishPackage(post)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#141C2B] hover:bg-slate-800 border border-slate-700/80 rounded-md transition-colors whitespace-nowrap"
                  >
                    {copiedId === post.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Copied Hindi Package
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Ready Package
                      </>
                    )}
                  </button>

                  {!isPublished ? (
                    <button
                      type="button"
                      disabled={isDispatching}
                      onClick={() => handleOfficialPublishAttempt(post)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
                    >
                      {isDispatching ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          Checking API...
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          Publish via Official API
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Published
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
