/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  query,
  where,
  limit,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {
  LayoutDashboard,
  Newspaper,
  Sparkles,
  Video,
  Calendar,
  Send,
  BarChart3,
  LogIn,
  LogOut,
  Database,
} from 'lucide-react';
import {
  auth,
  db,
  testConnection,
  signInWithGoogle,
  logOutFirebase,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import {
  ScriptRecord,
  VideoAssetRecord,
  CalendarPostRecord,
  ActivityItem,
  GameCategory,
  ProductionStatus,
  PublishStatus,
} from './utils/esportsDomain';
import {
  INITIAL_SCRIPTS,
  INITIAL_VIDEOS,
  INITIAL_CALENDAR_POSTS,
  INITIAL_ACTIVITIES,
  ASSET_IMAGES,
} from './utils/seedData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DashboardModule, ActiveTab } from './components/DashboardModule';
import { NewsResearchModule } from './components/NewsResearchModule';
import { ScriptGeneratorModule } from './components/ScriptGeneratorModule';
import { VideoProductionModule } from './components/VideoProductionModule';
import { ContentCalendarModule } from './components/ContentCalendarModule';
import {
  PublishingAnalyticsModule,
  TelegramSessionConfig,
} from './components/PublishingAnalyticsModule';
import { AutopilotRenderRequest } from './components/ReelVideoComposer';
import { ResilientImage } from './components/ResilientImage';
import { AutoDraftOutput } from './components/R9veAutoDraftPanel';
import {
  loadAllVoiceoversFromVault,
  saveVoiceoverToVault,
} from './lib/mediaVault';

const STORAGE_KEYS = {
  scripts: 'r9ve_scripts_v2',
  videos: 'r9ve_videos_v2',
  posts: 'r9ve_posts_v2',
  activities: 'r9ve_activities_v2',
};

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function formatTimestamp(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function MainWorkspace() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Workspace Data State
  const [scripts, setScripts] = useState<ScriptRecord[]>(() =>
    loadLocal(STORAGE_KEYS.scripts, INITIAL_SCRIPTS)
  );
  const [videos, setVideos] = useState<VideoAssetRecord[]>(() =>
    loadLocal(STORAGE_KEYS.videos, INITIAL_VIDEOS)
  );
  const [posts, setPosts] = useState<CalendarPostRecord[]>(() =>
    loadLocal(STORAGE_KEYS.posts, INITIAL_CALENDAR_POSTS)
  );
  const [activities, setActivities] = useState<ActivityItem[]>(() =>
    loadLocal(STORAGE_KEYS.activities, INITIAL_ACTIVITIES)
  );

  // Cross-Module Handoff State
  const [prefillTopic, setPrefillTopic] = useState<{
    topic: string;
    gameCategory: GameCategory;
    gameTitle: string;
  } | null>(null);
  const [autoDraftPreload, setAutoDraftPreload] = useState<AutoDraftOutput | null>(
    null
  );
  const [preselectedScriptForVideo, setPreselectedScriptForVideo] =
    useState<ScriptRecord | null>(null);
  const [preselectedVideoForCalendar, setPreselectedVideoForCalendar] =
    useState<VideoAssetRecord | null>(null);
  const [scriptAudioMap, setScriptAudioMap] = useState<Record<string, string>>({});
  const [telegramSessionConfig, setTelegramSessionConfig] =
    useState<TelegramSessionConfig>({
      botToken: '',
      chatId: '',
    });
  const [autopilotRenderRequest, setAutopilotRenderRequest] =
    useState<AutopilotRenderRequest | null>(null);

  // 1. Validate Firestore connection, listen to Firebase Auth, & load IndexedDB voiceovers
  useEffect(() => {
    testConnection();
    loadAllVoiceoversFromVault().then((map) => {
      setScriptAudioMap((prev) => ({ ...map, ...prev }));
    });
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  function handleStoreScriptAudio(scriptId: string, audioDataUrl: string) {
    setScriptAudioMap((prev) => ({ ...prev, [scriptId]: audioDataUrl }));
    saveVoiceoverToVault(scriptId, audioDataUrl);
  }

  function handleSendAutoDraftToReelRenderer(output: AutoDraftOutput) {
    handleStoreScriptAudio(output.scriptId, output.audioDataUrl);
    const now = new Date().toISOString();
    const scrRecord: ScriptRecord = {
      id: output.scriptId,
      ownerId: user?.uid || 'local_workspace',
      ...output.script,
      createdAt: now,
      updatedAt: now,
    };
    setPreselectedScriptForVideo(scrRecord);
    setActiveTab('videos');
  }

  function handleTriggerFullAutopilotRender(output: AutoDraftOutput) {
    handleStoreScriptAudio(output.scriptId, output.audioDataUrl);
    const now = new Date().toISOString();
    const scrRecord: ScriptRecord = {
      id: output.scriptId,
      ownerId: user?.uid || 'local_workspace',
      ...output.script,
      createdAt: now,
      updatedAt: now,
    };
    setPreselectedScriptForVideo(scrRecord);
    setAutopilotRenderRequest({
      scriptId: output.scriptId,
      autoSendToTelegram: true,
      requestId: Date.now(),
    });
    setActiveTab('videos');
  }

  // 2. Persist local workspace state when operating in local mode
  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(STORAGE_KEYS.scripts, JSON.stringify(scripts));
        localStorage.setItem(STORAGE_KEYS.videos, JSON.stringify(videos));
        localStorage.setItem(STORAGE_KEYS.posts, JSON.stringify(posts));
        localStorage.setItem(STORAGE_KEYS.activities, JSON.stringify(activities));
      } catch {
        // Ignore storage quota issues
      }
    }
  }, [scripts, videos, posts, activities, user]);

  // 3. Attach Firestore listeners ONLY when authReady && user is authenticated
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;

    const scriptsQuery = query(
      collection(db, 'scripts'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const unsubScripts = onSnapshot(
      scriptsQuery,
      (snap) => {
        const items: ScriptRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId),
            title: String(data.title),
            gameCategory: data.gameCategory,
            gameTitle: String(data.gameTitle),
            platform: data.platform,
            durationSeconds: data.durationSeconds,
            hook: String(data.hook),
            voiceover: String(data.voiceover),
            sceneDirections: String(data.sceneDirections),
            caption: String(data.caption),
            hashtags: String(data.hashtags),
            createdAt: formatTimestamp(data.createdAt),
            updatedAt: formatTimestamp(data.updatedAt),
          };
        });
        setScripts(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'scripts')
    );

    const videosQuery = query(
      collection(db, 'videos'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const unsubVideos = onSnapshot(
      videosQuery,
      (snap) => {
        const items: VideoAssetRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId),
            title: String(data.title),
            scriptId: String(data.scriptId),
            scriptTitle: String(data.scriptTitle),
            gameCategory: data.gameCategory,
            gameTitle: String(data.gameTitle),
            platform: data.platform,
            durationSeconds: data.durationSeconds,
            videoFileName: String(data.videoFileName),
            thumbnailUrl: String(data.thumbnailUrl),
            caption: String(data.caption),
            hashtags: String(data.hashtags),
            productionStatus: data.productionStatus,
            editorName: String(data.editorName),
            createdAt: formatTimestamp(data.createdAt),
            updatedAt: formatTimestamp(data.updatedAt),
          };
        });
        setVideos(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'videos')
    );

    const postsQuery = query(
      collection(db, 'calendarPosts'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const unsubPosts = onSnapshot(
      postsQuery,
      (snap) => {
        const items: CalendarPostRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId),
            title: String(data.title),
            videoId: String(data.videoId),
            platform: data.platform,
            gameCategory: data.gameCategory,
            gameTitle: String(data.gameTitle),
            scheduledDate: String(data.scheduledDate),
            scheduledTime: String(data.scheduledTime),
            caption: String(data.caption),
            hashtags: String(data.hashtags),
            publishStatus: data.publishStatus,
            createdAt: formatTimestamp(data.createdAt),
            updatedAt: formatTimestamp(data.updatedAt),
          };
        });
        setPosts(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'calendarPosts')
    );

    return () => {
      unsubScripts();
      unsubVideos();
      unsubPosts();
    };
  }, [authReady, uid]);

  function pushActivity(type: ActivityItem['type'], title: string, detail: string) {
    const newItem: ActivityItem = {
      id: `act_${Date.now()}`,
      type,
      title,
      detail,
      timestamp: 'Just now · IST',
    };
    setActivities((prev) => [newItem, ...prev.slice(0, 14)]);
  }

  async function handleGoogleAuthClick() {
    setAuthNotice(null);
    if (user) {
      await logOutFirebase();
      setScripts(loadLocal(STORAGE_KEYS.scripts, INITIAL_SCRIPTS));
      setVideos(loadLocal(STORAGE_KEYS.videos, INITIAL_VIDEOS));
      setPosts(loadLocal(STORAGE_KEYS.posts, INITIAL_CALENDAR_POSTS));
      return;
    }
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      setAuthNotice(
        err instanceof Error
          ? err.message
          : 'Google sign-in popup was closed. Continuing in local R9VE studio workspace.'
      );
    }
  }

  async function handleSeedCloudData() {
    if (!user) return;
    try {
      for (const scr of INITIAL_SCRIPTS) {
        await setDoc(doc(db, 'scripts', scr.id), {
          ownerId: user.uid,
          title: scr.title,
          gameCategory: scr.gameCategory,
          gameTitle: scr.gameTitle,
          platform: scr.platform,
          durationSeconds: scr.durationSeconds,
          hook: scr.hook,
          voiceover: scr.voiceover,
          sceneDirections: scr.sceneDirections,
          caption: scr.caption,
          hashtags: scr.hashtags,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const vid of INITIAL_VIDEOS) {
        await setDoc(doc(db, 'videos', vid.id), {
          ownerId: user.uid,
          title: vid.title,
          scriptId: vid.scriptId,
          scriptTitle: vid.scriptTitle,
          gameCategory: vid.gameCategory,
          gameTitle: vid.gameTitle,
          platform: vid.platform,
          durationSeconds: vid.durationSeconds,
          videoFileName: vid.videoFileName,
          thumbnailUrl: vid.thumbnailUrl,
          caption: vid.caption,
          hashtags: vid.hashtags,
          productionStatus: vid.productionStatus,
          editorName: vid.editorName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const post of INITIAL_CALENDAR_POSTS) {
        await setDoc(doc(db, 'calendarPosts', post.id), {
          ownerId: user.uid,
          title: post.title,
          videoId: post.videoId,
          platform: post.platform,
          gameCategory: post.gameCategory,
          gameTitle: post.gameTitle,
          scheduledDate: post.scheduledDate,
          scheduledTime: post.scheduledTime,
          caption: post.caption,
          hashtags: post.hashtags,
          publishStatus: post.publishStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      pushActivity(
        'script',
        'Seeded R9VE [R9] Cloud Firestore Roster Data',
        'Loaded initial R9VE Hinglish scripts, videos, and calendar into Firestore'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'scripts');
    }
  }

  // CRUD Handlers: Scripts
  async function handleSaveScript(
    scriptData: Omit<ScriptRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) {
    const docId = existingId || `scr_${Date.now()}`;
    if (user) {
      const path = `scripts/${docId}`;
      try {
        if (existingId) {
          await updateDoc(doc(db, 'scripts', docId), {
            ...scriptData,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'scripts', docId), {
            ownerId: user.uid,
            ...scriptData,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(
          error,
          existingId ? OperationType.UPDATE : OperationType.CREATE,
          path
        );
      }
    } else {
      const now = new Date().toISOString();
      if (existingId) {
        setScripts((prev) =>
          prev.map((s) =>
            s.id === existingId ? { ...s, ...scriptData, updatedAt: now } : s
          )
        );
      } else {
        const newRecord: ScriptRecord = {
          id: docId,
          ownerId: 'local_workspace',
          ...scriptData,
          createdAt: now,
          updatedAt: now,
        };
        setScripts((prev) => [newRecord, ...prev]);
      }
    }

    pushActivity(
      'script',
      `${existingId ? 'Updated' : 'Saved'} R9VE Script: ${scriptData.title}`,
      `${scriptData.gameTitle} · ${scriptData.platform} · ${scriptData.durationSeconds}s format`
    );
    return docId;
  }

  async function handleDeleteScript(scriptId: string) {
    if (user) {
      try {
        await deleteDoc(doc(db, 'scripts', scriptId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `scripts/${scriptId}`);
      }
    } else {
      setScripts((prev) => prev.filter((s) => s.id !== scriptId));
    }
  }

  // CRUD Handlers: Videos
  async function handleSaveVideo(
    videoData: Omit<VideoAssetRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) {
    const docId = `vid_${Date.now()}`;
    if (user) {
      try {
        await setDoc(doc(db, 'videos', docId), {
          ownerId: user.uid,
          ...videoData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `videos/${docId}`);
      }
    } else {
      const now = new Date().toISOString();
      const newVideo: VideoAssetRecord = {
        id: docId,
        ownerId: 'local_workspace',
        ...videoData,
        createdAt: now,
        updatedAt: now,
      };
      setVideos((prev) => [newVideo, ...prev]);
    }

    pushActivity(
      'video',
      `Registered Video Cut: ${videoData.title}`,
      `${videoData.videoFileName} (${videoData.productionStatus}) by ${videoData.editorName}`
    );
  }

  async function handleUpdateVideoStatus(
    videoId: string,
    nextStatus: ProductionStatus
  ) {
    if (user) {
      try {
        await updateDoc(doc(db, 'videos', videoId), {
          productionStatus: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `videos/${videoId}`);
      }
    } else {
      const now = new Date().toISOString();
      setVideos((prev) =>
        prev.map((v) =>
          v.id === videoId
            ? { ...v, productionStatus: nextStatus, updatedAt: now }
            : v
        )
      );
    }

    const found = videos.find((v) => v.id === videoId);
    pushActivity(
      'video',
      `Moved Video to ${nextStatus}`,
      `${found?.title || videoId} advanced to ${nextStatus}`
    );
  }

  async function handleDeleteVideo(videoId: string) {
    if (user) {
      try {
        await deleteDoc(doc(db, 'videos', videoId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `videos/${videoId}`);
      }
    } else {
      setVideos((prev) => prev.filter((v) => v.id !== videoId));
    }
  }

  // CRUD Handlers: Calendar Posts
  async function handleSavePost(
    postData: Omit<CalendarPostRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) {
    const docId = `post_${Date.now()}`;
    if (user) {
      try {
        await setDoc(doc(db, 'calendarPosts', docId), {
          ownerId: user.uid,
          ...postData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `calendarPosts/${docId}`
        );
      }
    } else {
      const now = new Date().toISOString();
      const newPost: CalendarPostRecord = {
        id: docId,
        ownerId: 'local_workspace',
        ...postData,
        createdAt: now,
        updatedAt: now,
      };
      setPosts((prev) => [newPost, ...prev]);
    }

    pushActivity(
      'calendar',
      `Scheduled ${postData.platform}: ${postData.title}`,
      `Scheduled for ${postData.scheduledDate} at ${postData.scheduledTime} IST`
    );
  }

  async function handleUpdatePostStatus(
    postId: string,
    newStatus: PublishStatus
  ) {
    if (user) {
      try {
        await updateDoc(doc(db, 'calendarPosts', postId), {
          publishStatus: newStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `calendarPosts/${postId}`
        );
      }
    } else {
      const now = new Date().toISOString();
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, publishStatus: newStatus, updatedAt: now } : p
        )
      );
    }

    pushActivity(
      'publishing',
      `Publishing Queue Status: ${newStatus}`,
      `Post ${postId} updated to ${newStatus}`
    );
  }

  async function handleDeletePost(postId: string) {
    if (user) {
      try {
        await deleteDoc(doc(db, 'calendarPosts', postId));
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.DELETE,
          `calendarPosts/${postId}`
        );
      }
    } else {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    }
  }

  const SIDEBAR_MODULES: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'news', label: 'News Research', icon: Newspaper },
    { id: 'scripts', label: 'AI Script Generator', icon: Sparkles },
    { id: 'videos', label: 'Video Production', icon: Video },
    { id: 'calendar', label: 'Content Calendar', icon: Calendar },
    { id: 'publishing', label: 'Publishing Manager', icon: Send },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-[#080B11] text-slate-100 flex flex-col">
      {/* Top Bar Contract: 3 Zones Separated by gap-8 */}
      <header className="flex items-center justify-between gap-8 px-6 py-3.5 bg-[#0B0F17] border-b border-slate-800/90 sticky top-0 z-30">
        {/* Zone 1: Single Text Element Brand Wordmark */}
        <a
          href="#dashboard"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('dashboard');
          }}
          className="text-xl font-bold tracking-wider text-white font-display whitespace-nowrap shrink-0"
        >
          R9VE Command Center [R9]
        </a>

        {/* Zone 2: 5 Concise Single-Line Text Navigation Links */}
        <nav
          aria-label="Primary Top Navigation"
          className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300"
        >
          <a
            href="#dashboard"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('dashboard');
            }}
            className={`hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'dashboard' ? 'text-[#38BDF8] underline' : ''
            }`}
          >
            Dashboard
          </a>
          <a
            href="#news"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('news');
            }}
            className={`hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'news' ? 'text-[#38BDF8] underline' : ''
            }`}
          >
            News Research
          </a>
          <a
            href="#scripts"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('scripts');
            }}
            className={`hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'scripts' ? 'text-[#38BDF8] underline' : ''
            }`}
          >
            AI Script Generator
          </a>
          <a
            href="#videos"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('videos');
            }}
            className={`hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'videos' ? 'text-[#38BDF8] underline' : ''
            }`}
          >
            Video Production
          </a>
          <a
            href="#calendar"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('calendar');
            }}
            className={`hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'calendar' ? 'text-[#38BDF8] underline' : ''
            }`}
          >
            Content Calendar
          </a>
        </nav>

        {/* Zone 3: 1 Primary Action Button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleGoogleAuthClick}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {user ? (
              <>
                <LogOut className="w-3.5 h-3.5" />
                Sign Out ({user.displayName?.split(' ')[0] || 'Cloud'})
              </>
            ) : (
              <>
                <LogIn className="w-3.5 h-3.5" />
                Sign In with Google
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Workspace Canvas: Left Sidebar + Primary Viewport */}
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Sidebar Navigation (256px desktop, horizontal scrollable bar on mobile) */}
        <aside
          aria-label="Command Modules Sidebar"
          className="w-full lg:w-64 bg-[#0B0F17] border-b lg:border-b-0 lg:border-r border-slate-800/90 shrink-0 flex flex-col justify-between"
        >
          <div className="p-3 lg:p-4 space-y-4">
            <div className="hidden lg:flex items-center gap-3 pb-4 border-b border-slate-800/80">
              <ResilientImage
                src={ASSET_IMAGES.directorAvatar}
                alt="R9VE [R9] Esports Media Director Profile"
                fallbackLabel="R9VE Director"
                className="w-10 h-10 rounded-full object-cover border border-slate-700 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  {user?.displayName || 'R9VE [R9] Media Desk'}
                </div>
                <div className="text-xs text-slate-400 truncate">
                  {user ? 'Firestore Cloud Synced' : 'Local Studio Workspace'}
                </div>
              </div>
            </div>

            <div className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {SIDEBAR_MODULES.map((mod) => {
                const Icon = mod.icon;
                const isActive = activeTab === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setActiveTab(mod.id)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#0070F3] text-white'
                        : 'text-slate-300 hover:text-white hover:bg-[#141C2B]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{mod.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cloud Seed Action when authenticated with an empty cloud database */}
          {user && scripts.length === 0 && (
            <div className="p-4 border-t border-slate-800/80">
              <button
                type="button"
                onClick={handleSeedCloudData}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#38BDF8] bg-[#141C2B] hover:bg-slate-800 border border-slate-700 rounded-md transition-colors whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5" />
                Load R9VE Demo Data
              </button>
            </div>
          )}
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {authNotice && (
            <div className="p-3 bg-[#101622] border border-slate-700 rounded-md flex items-center justify-between text-xs text-slate-300">
              <span>{authNotice}</span>
              <button
                type="button"
                onClick={() => setAuthNotice(null)}
                className="text-slate-400 hover:text-white ml-4"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardModule
              scripts={scripts}
              videos={videos}
              posts={posts}
              activities={activities}
              onNavigate={(tab) => setActiveTab(tab)}
              onSelectScriptForVideo={(scr) => {
                setPreselectedScriptForVideo(scr);
                setActiveTab('videos');
              }}
              onSaveScript={handleSaveScript}
              onStoreScriptAudio={handleStoreScriptAudio}
              onOpenAutoDraftInEditor={(output) => {
                setAutoDraftPreload(output);
                setActiveTab('scripts');
              }}
              onSendAutoDraftToReelRenderer={handleSendAutoDraftToReelRenderer}
              onTriggerFullAutopilotRender={handleTriggerFullAutopilotRender}
            />
          )}

          {activeTab === 'news' && (
            <NewsResearchModule
              onSendTopicToScriptGenerator={(params) => {
                setPrefillTopic(params);
                setActiveTab('scripts');
              }}
              onSaveScript={handleSaveScript}
              onStoreScriptAudio={handleStoreScriptAudio}
              onOpenAutoDraftInEditor={(output) => {
                setAutoDraftPreload(output);
                setActiveTab('scripts');
              }}
              onSendAutoDraftToReelRenderer={handleSendAutoDraftToReelRenderer}
              onTriggerFullAutopilotRender={handleTriggerFullAutopilotRender}
            />
          )}

          {activeTab === 'scripts' && (
            <ScriptGeneratorModule
              scripts={scripts}
              prefillTopic={prefillTopic}
              autoDraftPreload={autoDraftPreload}
              scriptAudioMap={scriptAudioMap}
              onStoreScriptAudio={handleStoreScriptAudio}
              onSaveScript={handleSaveScript}
              onDeleteScript={handleDeleteScript}
              onSendToVideoProduction={(scr) => {
                setPreselectedScriptForVideo(scr);
                setActiveTab('videos');
              }}
            />
          )}

          {activeTab === 'videos' && (
            <VideoProductionModule
              videos={videos}
              scripts={scripts}
              preselectedScript={preselectedScriptForVideo}
              scriptAudioMap={scriptAudioMap}
              onStoreScriptAudio={handleStoreScriptAudio}
              onSaveVideo={handleSaveVideo}
              onUpdateVideoStatus={handleUpdateVideoStatus}
              onDeleteVideo={handleDeleteVideo}
              onScheduleVideoOnCalendar={(vid) => {
                setPreselectedVideoForCalendar(vid);
                setActiveTab('calendar');
              }}
              telegramSessionConfig={telegramSessionConfig}
              autopilotRenderRequest={autopilotRenderRequest}
              onAutopilotRenderConsumed={() => setAutopilotRenderRequest(null)}
            />
          )}

          {activeTab === 'calendar' && (
            <ContentCalendarModule
              posts={posts}
              videos={videos}
              preselectedVideo={preselectedVideoForCalendar}
              onSavePost={handleSavePost}
              onDeletePost={handleDeletePost}
              onNavigateToPublishing={() => setActiveTab('publishing')}
            />
          )}

          {activeTab === 'publishing' && (
            <PublishingAnalyticsModule
              mode="publishing"
              posts={posts}
              scripts={scripts}
              videos={videos}
              onUpdatePostStatus={handleUpdatePostStatus}
              telegramSessionConfig={telegramSessionConfig}
              onUpdateTelegramSessionConfig={setTelegramSessionConfig}
            />
          )}

          {activeTab === 'analytics' && (
            <PublishingAnalyticsModule
              mode="analytics"
              posts={posts}
              scripts={scripts}
              videos={videos}
              onUpdatePostStatus={handleUpdatePostStatus}
              telegramSessionConfig={telegramSessionConfig}
              onUpdateTelegramSessionConfig={setTelegramSessionConfig}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainWorkspace />
    </ErrorBoundary>
  );
}
