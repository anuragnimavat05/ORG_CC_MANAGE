import React, { useState } from 'react';
import {
  Search,
  ExternalLink,
  Sparkles,
  ShieldCheck,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { GameCategory, VerifiedNewsTopic, ScriptRecord } from '../utils/esportsDomain';
import { VERIFIED_INDIAN_ESPORTS_TOPICS } from '../utils/seedData';
import { R9veAutoDraftPanel, AutoDraftOutput } from './R9veAutoDraftPanel';

interface NewsResearchModuleProps {
  onSendTopicToScriptGenerator: (params: {
    topic: string;
    gameCategory: GameCategory;
    gameTitle: string;
  }) => void;
  onSaveScript: (
    scriptData: Omit<ScriptRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<string>;
  onStoreScriptAudio: (scriptId: string, audioDataUrl: string) => void;
  onOpenAutoDraftInEditor: (output: AutoDraftOutput) => void;
  onSendAutoDraftToReelRenderer: (output: AutoDraftOutput) => void;
  onTriggerFullAutopilotRender: (output: AutoDraftOutput) => void;
}

interface GroundedSearchResult {
  summary: string;
  sources: { title: string; url: string }[];
  category: string;
  queriedAt: string;
}

export function NewsResearchModule({
  onSendTopicToScriptGenerator,
  onSaveScript,
  onStoreScriptAudio,
  onOpenAutoDraftInEditor,
  onSendAutoDraftToReelRenderer,
  onTriggerFullAutopilotRender,
}: NewsResearchModuleProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | GameCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [groundedResult, setGroundedResult] = useState<GroundedSearchResult | null>(
    null
  );

  const filteredTopics: VerifiedNewsTopic[] = VERIFIED_INDIAN_ESPORTS_TOPICS.filter(
    (topic) => {
      const matchesCategory =
        selectedCategory === 'All' || topic.gameCategory === selectedCategory;
      const matchesQuery =
        !searchQuery.trim() ||
        topic.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        topic.gameTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        topic.factualSummary.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesQuery;
    }
  );

  async function handleLiveGroundedSearch(e: React.FormEvent) {
    e.preventDefault();
    setIsSearching(true);
    setSearchError(null);

    try {
      const response = await fetch('/api/news/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: selectedCategory,
          customQuery: searchQuery.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch verified news.');
      }
      setGroundedResult(data);
    } catch (err: unknown) {
      setSearchError(
        err instanceof Error ? err.message : 'Unable to complete live news search.'
      );
    } finally {
      setIsSearching(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* 1-Click R9VE Auto-Draft Pipeline */}
      <R9veAutoDraftPanel
        onSaveScript={onSaveScript}
        onStoreScriptAudio={onStoreScriptAudio}
        onOpenInScriptEditor={onOpenAutoDraftInEditor}
        onSendToReelRenderer={onSendAutoDraftToReelRenderer}
        onTriggerFullAutopilotRender={onTriggerFullAutopilotRender}
      />

      {/* Header & Integrity Notice */}
      <div className="bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>R9VE [R9] Factual Grounding Policy · Zero Fabricated News or Statistics</span>
            </div>
            <h1 className="text-2xl font-bold tracking-wide text-white mt-1">
              R9VE Esports News Research & Verification Desk
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Filter verified competitive hubs across BGMI, Valorant, CS2, Free Fire, Dota 2, and
              Global Esports or run a live Google Search-grounded query via Gemini.
            </p>
          </div>

          {/* Interactive Category Filter Bar */}
          <div
            role="group"
            aria-label="Filter news by game category"
            className="flex items-center gap-1 p-1 bg-[#080B11] border border-slate-800 rounded-lg shrink-0"
          >
            {(['All', 'Mobile', 'PC', 'Console'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-[#0070F3] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {cat === 'All' ? 'All Categories' : `${cat} Games`}
              </button>
            ))}
          </div>
        </div>

        {/* Search Input + Live Google Search Grounding Trigger */}
        <form
          onSubmit={handleLiveGroundedSearch}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search esports news topics"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search BGMI LAN, Valorant South Asia, CS2 Major, Free Fire, Dota 2, or Global Esports..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#080B11] border border-slate-800 rounded-md text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#0070F3]"
            />
          </div>
          <button
            type="submit"
            disabled={isSearching}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {isSearching ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Verifying Sources via Google Search...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                Run Live Grounded Web Search
              </>
            )}
          </button>
        </form>

        {searchError && (
          <div className="p-3 bg-red-950/40 border border-red-800/60 rounded-md flex items-start gap-2.5 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{searchError}</span>
          </div>
        )}
      </div>

      {/* Live Grounded Search Results (when triggered) */}
      {groundedResult && (
        <div className="bg-[#0F1420] border border-[#0070F3]/60 rounded-lg p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="text-xs text-[#38BDF8] font-medium">
              Live Google Search Grounded Briefing · Category: {groundedResult.category}
            </div>
            <div className="text-xs text-slate-400 font-mono tabular-nums">
              Verified at {new Date(groundedResult.queriedAt).toLocaleTimeString()}
            </div>
          </div>

          <div className="text-sm text-slate-200 whitespace-pre-line leading-relaxed">
            {groundedResult.summary}
          </div>

          {groundedResult.sources.length > 0 && (
            <div className="pt-3 border-t border-slate-800/80 space-y-2">
              <div className="text-xs font-semibold text-slate-400">
                Verified Source Links ({groundedResult.sources.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {groundedResult.sources.map((src, idx) => (
                  <a
                    key={`${src.url}-${idx}`}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 p-2.5 bg-[#080B11] border border-slate-800 hover:border-[#0070F3] rounded text-xs text-slate-200 transition-colors"
                  >
                    <span className="truncate">{src.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Curated Official Indian Esports Reference Sources & Story Angles */}
      <div className="bg-[#0F1420] border border-slate-800/90 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div>
            <h2 className="text-xl font-bold tracking-wide text-white">
              Verified Esports Sources & R9VE Hinglish Content Topics
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Official circuit portals with publication dates and pre-vetted R9VE [R9] Hinglish
              story angles
            </p>
          </div>
          <span className="text-xs text-slate-400 font-mono tabular-nums">
            Showing {filteredTopics.length} Verified Topics
          </span>
        </div>

        {filteredTopics.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm text-slate-400">
              No verified topics match your current filter. Try clearing the search text or running
              a live grounded search above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {filteredTopics.map((topic) => (
              <article
                key={topic.id}
                className="py-5 first:pt-1 last:pb-1 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-2 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="text-[#38BDF8] font-medium">
                      {topic.gameCategory}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{topic.gameTitle}</span>
                    <span aria-hidden="true">·</span>
                    <span>Source: {topic.sourceName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Published {topic.publishedDate}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-white">
                    {topic.title}
                  </h3>

                  <p className="text-sm text-slate-300 leading-relaxed">
                    {topic.factualSummary}
                  </p>

                  <div className="text-xs text-slate-300 pt-1">
                    <span className="text-slate-400">Recommended R9VE Hinglish Angle: </span>
                    <span className="text-slate-100 font-medium">
                      {topic.hindiContentAngle}
                    </span>
                  </div>
                </div>

                <div className="flex sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onSendTopicToScriptGenerator({
                        topic: topic.hindiContentAngle,
                        gameCategory: topic.gameCategory,
                        gameTitle: topic.gameTitle.split('/')[0].trim(),
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#005FD1] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Draft R9VE Script
                  </button>
                  <a
                    href={topic.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white bg-[#141C2B] hover:bg-slate-800 border border-slate-700/80 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Official Source</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
