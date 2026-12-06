import React from 'react';
import {
  Sparkles,
  Video,
  Calendar,
  ArrowUpRight,
  Newspaper,
  Send,
} from 'lucide-react';
import {
  ScriptRecord,
  VideoAssetRecord,
  CalendarPostRecord,
  ActivityItem,
  calculateDashboardKpis,
} from '../utils/esportsDomain';
import { ASSET_IMAGES } from '../utils/seedData';
import { ResilientImage } from './ResilientImage';

export type ActiveTab =
  | 'dashboard'
  | 'news'
  | 'scripts'
  | 'videos'
  | 'calendar'
  | 'publishing'
  | 'analytics';

interface DashboardModuleProps {
  scripts: ScriptRecord[];
  videos: VideoAssetRecord[];
  posts: CalendarPostRecord[];
  activities: ActivityItem[];
  onNavigate: (tab: ActiveTab) => void;
  onSelectScriptForVideo: (script: ScriptRecord) => void;
}

export function DashboardModule({
  scripts,
  videos,
  posts,
  activities,
  onNavigate,
  onSelectScriptForVideo,
}: DashboardModuleProps) {
  const kpis = calculateDashboardKpis(scripts, videos, posts);

  const upcomingPosts = [...posts]
    .sort((a, b) =>
      `${a.scheduledDate}T${a.scheduledTime}`.localeCompare(
        `${b.scheduledDate}T${b.scheduledTime}`
      )
    )
    .slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Hero Split Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="whitespace-nowrap">Indian Competitive Gaming Operations</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">Mobile / PC / Console</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">Default Language: Conversational Hindi</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-wide text-white">
              Esports Media & Social Command Center
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
              Centralize Hindi short-form scripting, video production tracking, and verified
              content scheduling across BGMI, Valorant, Counter-Strike 2, and EA Sports FC 26.
            </p>
          </div>

          <div className="pt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('scripts')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Generate Hindi Script
            </button>
            <button
              type="button"
              onClick={() => onNavigate('videos')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-200 bg-[#161E2E] hover:bg-slate-800 border border-slate-700/80 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Video className="w-3.5 h-3.5" />
              Manage Video Pipeline
            </button>
            <button
              type="button"
              onClick={() => onNavigate('news')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-200 bg-[#161E2E] hover:bg-slate-800 border border-slate-700/80 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Newspaper className="w-3.5 h-3.5" />
              Research Indian Esports News
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-lg overflow-hidden border border-slate-800/90 min-h-[220px]">
          <ResilientImage
            src={ASSET_IMAGES.mobileLanStage}
            alt="Indian mobile esports LAN tournament stage in Mumbai"
            fallbackLabel="Indian Esports LAN Arena Broadcast"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex flex-col justify-end p-5">
            <div className="flex items-center gap-2 text-xs text-slate-300 mb-1">
              <span>Featured Production</span>
              <span aria-hidden="true">·</span>
              <span>BGMI Pro Series Split</span>
            </div>
            <p className="text-base font-semibold text-white">
              Erangel Bridge Block 1v3 Tactical Breakdown (Hindi Reel)
            </p>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section
        aria-label="Key Performance Metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="bg-[#0F1420] border border-slate-800/90 rounded-lg p-5">
          <div className="text-xs text-slate-400">
            Total Content Produced · Scripts & Videos
          </div>
          <div
            data-testid="kpi-total-content"
            className="mt-2 text-3xl font-bold text-white font-mono tabular-nums"
          >
            {kpis.totalContentProduced}
          </div>
          <div className="mt-2 text-xs text-slate-400 font-mono tabular-nums">
            {kpis.scriptsCount} Hindi Scripts · {kpis.videosCount} Video Cuts
          </div>
        </div>

        <div className="bg-[#0F1420] border border-slate-800/90 rounded-lg p-5">
          <div className="text-xs text-slate-400">
            Published Posts · Live on Channels
          </div>
          <div
            data-testid="kpi-published-posts"
            className="mt-2 text-3xl font-bold text-emerald-400 font-mono tabular-nums"
          >
            {kpis.publishedPosts}
          </div>
          <div className="mt-2 text-xs text-slate-400 font-mono tabular-nums">
            Verified via Content Calendar
          </div>
        </div>

        <div className="bg-[#0F1420] border border-slate-800/90 rounded-lg p-5">
          <div className="text-xs text-slate-400">
            Pending Posts · Queued & Drafts
          </div>
          <div
            data-testid="kpi-pending-posts"
            className="mt-2 text-3xl font-bold text-amber-400 font-mono tabular-nums"
          >
            {kpis.pendingPosts}
          </div>
          <div className="mt-2 text-xs text-slate-400 font-mono tabular-nums">
            {kpis.instagramCount} Instagram · {kpis.youtubeCount} YouTube
          </div>
        </div>

        <div className="bg-[#0F1420] border border-slate-800/90 rounded-lg p-5">
          <div className="text-xs text-slate-400">
            Approved Video Masters · Ready
          </div>
          <div
            data-testid="kpi-approved-videos"
            className="mt-2 text-3xl font-bold text-[#38BDF8] font-mono tabular-nums"
          >
            {kpis.approvedVideos}
          </div>
          <div className="mt-2 text-xs text-slate-400 font-mono tabular-nums">
            {kpis.videosInProduction} Active in Editing Pipeline
          </div>
        </div>
      </section>

      {/* Main Content Grid: Content Calendar Schedule + Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Content Calendar Snapshot (7 cols) */}
        <div className="lg:col-span-7 bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
            <div>
              <h2 className="text-xl font-bold tracking-wide text-white">
                Content Calendar Overview
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Upcoming and published short-form drops across Instagram Reels and YouTube Shorts
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#38BDF8] hover:text-white bg-[#141C2B] hover:bg-[#0070F3] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Calendar className="w-3.5 h-3.5" />
              Open Full Calendar
            </button>
          </div>

          {upcomingPosts.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-400">
                No scheduled posts in the calendar yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0070F3] rounded-md"
              >
                Schedule First Post
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800/80 text-xs text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Campaign & Game</th>
                    <th className="py-2.5 px-3 font-medium">Platform</th>
                    <th className="py-2.5 px-3 font-medium">Schedule (IST)</th>
                    <th className="py-2.5 pl-3 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-sm">
                  {upcomingPosts.map((post) => (
                    <tr
                      key={post.id}
                      className="hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-100">
                          {post.title}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {post.gameCategory} · {post.gameTitle}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-300 whitespace-nowrap">
                        {post.platform}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-300 font-mono tabular-nums whitespace-nowrap">
                        {post.scheduledDate} · {post.scheduledTime}
                      </td>
                      <td className="py-3 pl-3 text-xs text-right font-medium whitespace-nowrap">
                        <span
                          className={
                            post.publishStatus === 'Published'
                              ? 'text-emerald-400'
                              : post.publishStatus === 'Queued'
                              ? 'text-[#38BDF8]'
                              : 'text-amber-400'
                          }
                        >
                          {post.publishStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Activity & Latest Hindi Scripts (5 cols) */}
        <div className="lg:col-span-5 bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
            <div>
              <h2 className="text-xl font-bold tracking-wide text-white">
                Recent Studio Activity
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Live production log across scripting, editing, and publishing queue
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('publishing')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-[#141C2B] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Queue
            </button>
          </div>

          <div className="divide-y divide-slate-800/60">
            {activities.slice(0, 5).map((item) => (
              <div key={item.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="capitalize">{item.type} Update</span>
                  <span className="font-mono tabular-nums">{item.timestamp}</span>
                </div>
                <p className="text-sm font-medium text-slate-100">{item.title}</p>
                <p className="text-xs text-slate-400">{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
            <div className="text-xs font-semibold text-slate-300">
              Latest Conversational Hindi Scripts Ready for Video Production
            </div>
            {scripts.slice(0, 2).map((scr) => (
              <div
                key={scr.id}
                className="flex items-center justify-between gap-3 py-2 border-b border-slate-800/50 last:border-0"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-200 truncate">
                    {scr.title}
                  </p>
                  <p className="text-xs text-slate-400 font-mono tabular-nums">
                    {scr.gameTitle} · {scr.platform} · {scr.durationSeconds}s
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectScriptForVideo(scr)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#38BDF8] hover:text-white bg-[#141C2B] hover:bg-[#0070F3] rounded transition-colors whitespace-nowrap shrink-0"
                >
                  Link Video
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
