import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Plus,
  Send,
  Trash2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import {
  CalendarPostRecord,
  VideoAssetRecord,
  GameCategory,
  SocialPlatform,
  PublishStatus,
  validateCalendarPostInput,
} from '../utils/esportsDomain';

interface ContentCalendarModuleProps {
  posts: CalendarPostRecord[];
  videos: VideoAssetRecord[];
  preselectedVideo?: VideoAssetRecord | null;
  onSavePost: (
    postData: Omit<CalendarPostRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeletePost: (postId: string) => Promise<void>;
  onNavigateToPublishing: () => void;
}

export function ContentCalendarModule({
  posts,
  videos,
  preselectedVideo,
  onSavePost,
  onDeletePost,
  onNavigateToPublishing,
}: ContentCalendarModuleProps) {
  const [platformFilter, setPlatformFilter] = useState<'All' | SocialPlatform>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Upcoming' | 'Published'>('All');

  const [title, setTitle] = useState('');
  const [videoId, setVideoId] = useState<string>(
    preselectedVideo?.id || videos[0]?.id || 'none'
  );
  const [platform, setPlatform] = useState<SocialPlatform>('Instagram Reel');
  const [gameCategory, setGameCategory] = useState<GameCategory>('Mobile');
  const [gameTitle, setGameTitle] = useState('BGMI');
  const [scheduledDate, setScheduledDate] = useState('2026-12-09');
  const [scheduledTime, setScheduledTime] = useState('19:30');
  const [caption, setCaption] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [publishStatus, setPublishStatus] = useState<PublishStatus>('Queued');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedVideo) {
      applyVideoDetails(preselectedVideo);
    } else if (videos[0] && !title) {
      applyVideoDetails(videos[0]);
    }
  }, [preselectedVideo]);

  function applyVideoDetails(vid: VideoAssetRecord) {
    setVideoId(vid.id);
    setTitle(vid.title.replace(/—.*$/, '').trim());
    setPlatform(vid.platform);
    setGameCategory(vid.gameCategory);
    setGameTitle(vid.gameTitle);
    setCaption(vid.caption);
    setHashtags(vid.hashtags);
  }

  function handleVideoDropdownChange(selectedId: string) {
    setVideoId(selectedId);
    const found = videos.find((v) => v.id === selectedId);
    if (found) {
      applyVideoDetails(found);
    }
  }

  async function handleSchedulePost(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const payload = {
      title: title.trim(),
      videoId: videoId || 'none',
      platform,
      gameCategory,
      gameTitle: gameTitle.trim(),
      scheduledDate: scheduledDate.trim(),
      scheduledTime: scheduledTime.trim(),
      caption: caption.trim(),
      hashtags: hashtags.trim(),
      publishStatus,
    };

    const validation = validateCalendarPostInput(payload);
    if (!validation.valid) {
      setErrorMsg(validation.error || 'Please complete all required schedule fields.');
      return;
    }

    await onSavePost(payload);
    setSuccessMsg(
      `Scheduled "${payload.title}" for ${payload.scheduledDate} at ${payload.scheduledTime} IST.`
    );
  }

  const filteredPosts = [...posts]
    .filter((post) => {
      const matchPlat = platformFilter === 'All' || post.platform === platformFilter;
      const matchStat =
        statusFilter === 'All' ||
        (statusFilter === 'Published' && post.publishStatus === 'Published') ||
        (statusFilter === 'Upcoming' && post.publishStatus !== 'Published');
      return matchPlat && matchStat;
    })
    .sort((a, b) =>
      `${a.scheduledDate}T${a.scheduledTime}`.localeCompare(
        `${b.scheduledDate}T${b.scheduledTime}`
      )
    );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Schedule Post Form (5 cols) */}
      <div className="lg:col-span-5 bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-5">
        <div className="border-b border-slate-800/80 pb-4">
          <div className="text-xs text-[#38BDF8] font-medium">
            IST Broadcast Windows · Instagram Reels & YouTube Shorts
          </div>
          <h1 className="text-2xl font-bold tracking-wide text-white mt-0.5">
            Schedule Content Drop
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Assign an approved video cut to a date and time slot on the organizational calendar.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 bg-red-950/40 border border-red-800/60 rounded-md flex items-center gap-2 text-xs text-red-300"
          >
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-md text-xs text-emerald-300">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSchedulePost} className="space-y-4">
          <div>
            <label
              htmlFor="calendar-video-select"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Link Video Asset from Production Manager
            </label>
            <select
              id="calendar-video-select"
              value={videoId}
              onChange={(e) => handleVideoDropdownChange(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
            >
              <option value="none">Standalone Campaign Post</option>
              {videos.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.title} ({v.productionStatus})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="calendar-title-input"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Post Campaign Title
            </label>
            <input
              id="calendar-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., BGMI Erangel Bridge 1v3 Tactical Reel"
              className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="calendar-platform-select"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Content Type / Platform
              </label>
              <select
                id="calendar-platform-select"
                value={platform}
                onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
                className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
              >
                <option value="Instagram Reel">Instagram Reel</option>
                <option value="YouTube Shorts">YouTube Shorts</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="calendar-status-select"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Initial Queue Status
              </label>
              <select
                id="calendar-status-select"
                value={publishStatus}
                onChange={(e) => setPublishStatus(e.target.value as PublishStatus)}
                className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
              >
                <option value="Queued">Queued for Publishing</option>
                <option value="Draft">Calendar Draft</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="calendar-date-input"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Scheduled Date (YYYY-MM-DD)
              </label>
              <input
                id="calendar-date-input"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 font-mono tabular-nums focus:outline-none focus:border-[#0070F3]"
              />
            </div>

            <div>
              <label
                htmlFor="calendar-time-input"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Scheduled Time (IST 24h)
              </label>
              <input
                id="calendar-time-input"
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 font-mono tabular-nums focus:outline-none focus:border-[#0070F3]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="calendar-caption-input"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Hindi Caption
            </label>
            <textarea
              id="calendar-caption-input"
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 focus:outline-none focus:border-[#0070F3]"
            />
          </div>

          <div>
            <label
              htmlFor="calendar-hashtags-input"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Hashtags
            </label>
            <input
              id="calendar-hashtags-input"
              type="text"
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#080B11] border border-slate-800 rounded-md text-[#38BDF8] font-mono text-xs focus:outline-none focus:border-[#0070F3]"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Post to Content Calendar
          </button>
        </form>
      </div>

      {/* Right Column: Scheduled & Published Content Timeline (7 cols) */}
      <div className="lg:col-span-7 bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div>
            <h2 className="text-xl font-bold tracking-wide text-white">
              Content Calendar Schedule
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Chronological schedule of upcoming and published short-form posts
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Platform Filter */}
            <div className="flex items-center gap-1 p-1 bg-[#080B11] border border-slate-800 rounded-md">
              {(['All', 'Instagram Reel', 'YouTube Shorts'] as const).map((plat) => (
                <button
                  key={plat}
                  type="button"
                  onClick={() => setPlatformFilter(plat)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    platformFilter === plat
                      ? 'bg-[#0070F3] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {plat === 'All' ? 'All Platforms' : plat}
                </button>
              ))}
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1 p-1 bg-[#080B11] border border-slate-800 rounded-md">
              {(['All', 'Upcoming', 'Published'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-[#0070F3] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredPosts.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <CalendarIcon className="w-6 h-6 text-slate-500 mx-auto" />
            <p className="text-sm text-slate-400">
              No scheduled posts match your current platform or status filter.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {filteredPosts.map((post) => (
              <div
                key={post.id}
                className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="font-mono tabular-nums text-white font-semibold inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
                      {post.scheduledDate} · {post.scheduledTime} IST
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#38BDF8] font-medium">{post.platform}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {post.gameCategory} / {post.gameTitle}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-white">
                    {post.title}
                  </h3>

                  <p className="text-xs text-slate-300 line-clamp-2">
                    {post.caption}
                  </p>

                  <div className="text-xs font-mono text-slate-400 truncate">
                    {post.hashtags}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-xs font-semibold ${
                      post.publishStatus === 'Published'
                        ? 'text-emerald-400'
                        : post.publishStatus === 'Queued'
                        ? 'text-[#38BDF8]'
                        : 'text-amber-400'
                    }`}
                  >
                    {post.publishStatus}
                  </span>

                  {post.publishStatus !== 'Published' && (
                    <button
                      type="button"
                      onClick={onNavigateToPublishing}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#141C2B] hover:bg-[#0070F3] border border-slate-700/80 rounded-md transition-colors whitespace-nowrap"
                    >
                      <Send className="w-3 h-3" />
                      Publishing Queue
                    </button>
                  )}

                  <button
                    type="button"
                    aria-label={`Delete scheduled post ${post.title}`}
                    onClick={() => onDeletePost(post.id)}
                    className="p-1.5 text-slate-400 hover:text-red-400 transition-colors"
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
