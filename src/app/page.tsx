"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { useStore } from '../lib/store';
import { Verdict, ActivityType, Participant, Submission } from '../lib/types';
import { MOCK_PROBLEMS } from '../data/mockData';
import { 
  Trophy, 
  Users, 
  FileText, 
  Activity as ActivityIcon, 
  Clock, 
  Search, 
  RotateCw, 
  Undo, 
  Lock, 
  Unlock, 
  Sun, 
  Moon, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  ChevronLeft, 
  ChevronRight,
  Filter,
  Flame,
  School,
  Hash,
  Download
} from 'lucide-react';

export default function Home() {
  const {
    contest,
    metrics,
    participants,
    submissions,
    activities,
    isFrozen,
    frozenRankings,
    undoStack,
    theme,
    activeTab,
    filters,
    updateCountdown,
    toggleFreeze,
    rejudgeSubmission,
    undoLastRejudge,
    setParticipantFilter,
    setSubmissionFilter,
    setActiveTab,
    toggleTheme,
  } = useStore();

  const [mounted, setMounted] = useState(false);
  const [rejudgeSubId, setRejudgeSubId] = useState<string | null>(null);
  const [rejudgeVerdict, setRejudgeVerdict] = useState<Verdict>(Verdict.Accepted);

  // Pagination for Participants Table
  const [participantPage, setParticipantPage] = useState(1);
  const participantPageSize = 10;

  // Sorting for Participants Table
  const [partSortField, setPartSortField] = useState<'rank' | 'name' | 'solved' | 'penalty'>('rank');
  const [partSortAsc, setPartSortAsc] = useState<boolean>(true);

  // Countdown timer effect
  useEffect(() => {
    setMounted(true);
    const interval = setInterval(() => {
      updateCountdown();
    }, 1000);
    return () => clearInterval(interval);
  }, [updateCountdown]);

  // Synchronize system dark mode class on HTML node
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Keyboard Shortcuts Effect
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Esc to close rejudge modal
      if (e.key === 'Escape' && rejudgeSubId !== null) {
        setRejudgeSubId(null);
        return;
      }

      // Check if user is typing in any input field
      const activeEl = document.activeElement;
      const isTyping = activeEl && (
        activeEl.tagName === 'INPUT' || 
        activeEl.tagName === 'SELECT' || 
        activeEl.tagName === 'TEXTAREA' || 
        activeEl.getAttribute('contenteditable') === 'true'
      );
      if (isTyping) return;

      // 2. Alt + Number to switch tabs
      if (e.altKey) {
        if (e.key === '1') {
          setActiveTab('overview');
          e.preventDefault();
        } else if (e.key === '2') {
          setActiveTab('participants');
          e.preventDefault();
        } else if (e.key === '3') {
          setActiveTab('submissions');
          e.preventDefault();
        } else if (e.key === '4') {
          setActiveTab('leaderboard');
          e.preventDefault();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [rejudgeSubId, setActiveTab]);

  // Export Leaderboard to CSV
  const exportToCSV = () => {
    const headers = ['Rank', 'Name', 'Institution', 'Problems Solved', 'Penalty Time (min)'];
    const rows = leaderboardDisplay.map(p => [
      p.currentRank,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.institution.replace(/"/g, '""')}"`,
      p.problemsSolved,
      p.penaltyTime
    ]);

    const csvString = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `leaderboard_${isFrozen ? 'frozen' : 'live'}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Derived metrics for problem statistics (Overview page)
  const problemStats = useMemo(() => {
    return MOCK_PROBLEMS.map(prob => {
      const probSubs = submissions.filter(s => s.problemId === prob.id);
      const ac = probSubs.filter(s => s.verdict === Verdict.Accepted).length;
      return {
        ...prob,
        total: probSubs.length,
        ac,
        rate: probSubs.length > 0 ? Math.round((ac / probSubs.length) * 100) : 0
      };
    });
  }, [submissions]);

  // List of unique institutions for filtering
  const institutionsList = useMemo(() => {
    const list = new Set(participants.map(p => p.institution));
    return ['ALL', ...Array.from(list)];
  }, [participants]);

  // Filtered and Sorted Participants
  const processedParticipants = useMemo(() => {
    let result = [...participants];

    // Filter
    if (filters.participants.search) {
      const q = filters.participants.search.toLowerCase();
      result = result.filter(p => p.name.toLowerCase().includes(q));
    }
    if (filters.participants.institution !== 'ALL') {
      result = result.filter(p => p.institution === filters.participants.institution);
    }
    result = result.filter(p => 
      p.problemsSolved >= filters.participants.minProblems && 
      p.problemsSolved <= filters.participants.maxProblems
    );

    // Sort
    result.sort((a, b) => {
      let valA: any = a.currentRank;
      let valB: any = b.currentRank;

      if (partSortField === 'name') {
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
      } else if (partSortField === 'solved') {
        valA = a.problemsSolved;
        valB = b.problemsSolved;
      } else if (partSortField === 'penalty') {
        valA = a.penaltyTime;
        valB = b.penaltyTime;
      }

      if (valA < valB) return partSortAsc ? -1 : 1;
      if (valA > valB) return partSortAsc ? 1 : -1;
      return 0;
    });

    return result;
  }, [participants, filters.participants, partSortField, partSortAsc]);

  // Paginated Participants
  const paginatedParticipants = useMemo(() => {
    const start = (participantPage - 1) * participantPageSize;
    return processedParticipants.slice(start, start + participantPageSize);
  }, [processedParticipants, participantPage]);

  const totalParticipantPages = Math.ceil(processedParticipants.length / participantPageSize);

  // Filtered Submissions
  const filteredSubmissions = useMemo(() => {
    let result = [...submissions];

    if (filters.submissions.search) {
      const q = filters.submissions.search.toLowerCase();
      result = result.filter(s => s.participantName.toLowerCase().includes(q) || s.participantId.toLowerCase().includes(q));
    }
    if (filters.submissions.verdict !== 'ALL') {
      result = result.filter(s => s.verdict === filters.submissions.verdict);
    }
    if (filters.submissions.problemId !== 'ALL') {
      result = result.filter(s => s.problemId === filters.submissions.problemId);
    }

    // Sort by submission time descending
    result.sort((a, b) => new Date(b.submissionTime).getTime() - new Date(a.submissionTime).getTime());
    return result;
  }, [submissions, filters.submissions]);

  // Leaderboard Display (Respect Freeze Mode)
  const leaderboardDisplay = useMemo(() => {
    if (isFrozen && frozenRankings) {
      return frozenRankings;
    }
    return [...participants].sort((a, b) => a.currentRank - b.currentRank);
  }, [isFrozen, frozenRankings, participants]);

  // Top 3 Podium
  const podium = useMemo(() => {
    return leaderboardDisplay.slice(0, 3);
  }, [leaderboardDisplay]);

  const leaderboardTableData = useMemo(() => {
    return leaderboardDisplay.slice(3);
  }, [leaderboardDisplay]);

  // Format countdown timer
  const formatTimer = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const toggleSort = (field: 'rank' | 'name' | 'solved' | 'penalty') => {
    if (partSortField === field) {
      setPartSortAsc(!partSortAsc);
    } else {
      setPartSortField(field);
      setPartSortAsc(field === 'name' ? true : true); // default asc
    }
    setParticipantPage(1);
  };

  const getVerdictStyle = (v: Verdict) => {
    switch (v) {
      case Verdict.Accepted:
        return 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20';
      case Verdict.WrongAnswer:
        return 'bg-rose-500/10 text-rose-500 border border-rose-500/20';
      case Verdict.TimeLimitExceeded:
        return 'bg-amber-500/10 text-amber-500 border border-amber-500/20';
      case Verdict.RuntimeError:
        return 'bg-violet-500/10 text-violet-500 border border-violet-500/20';
      case Verdict.Pending:
        return 'bg-zinc-500/10 text-zinc-400 border border-zinc-500/20';
      case Verdict.Running:
        return 'bg-sky-500/10 text-sky-500 border border-sky-500/20 animate-pulse';
    }
  };

  const getVerdictIcon = (v: Verdict) => {
    switch (v) {
      case Verdict.Accepted:
        return <CheckCircle className="w-3.5 h-3.5" />;
      case Verdict.WrongAnswer:
        return <XCircle className="w-3.5 h-3.5" />;
      case Verdict.TimeLimitExceeded:
        return <Clock className="w-3.5 h-3.5" />;
      case Verdict.RuntimeError:
        return <AlertTriangle className="w-3.5 h-3.5" />;
      default:
        return <RotateCw className="w-3.5 h-3.5 animate-spin" />;
    }
  };

  const openRejudgeModal = (sub: Submission) => {
    setRejudgeSubId(sub.id);
    setRejudgeVerdict(sub.verdict);
  };

  const handleConfirmRejudge = () => {
    if (rejudgeSubId) {
      rejudgeSubmission(rejudgeSubId, rejudgeVerdict);
      setRejudgeSubId(null);
    }
  };

  if (!mounted) return null;

  return (
    <div className={`min-h-screen flex flex-col ${theme === 'dark' ? 'bg-zinc-950 text-zinc-100' : 'bg-slate-50 text-slate-800'} font-sans antialiased transition-colors duration-300`}>
      {/* Top Navbar */}
      <header className={`sticky top-0 z-40 border-b flex items-center justify-between px-6 py-4 backdrop-blur-md ${theme === 'dark' ? 'bg-zinc-900/80 border-zinc-800' : 'bg-white/80 border-slate-200'}`}>
        <div className="flex items-center gap-3">
          <div className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
          </div>
          <div>
            <h1 className="font-bold tracking-tight text-lg sm:text-xl flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-500 fill-orange-500/20" />
              <span>{contest.name}</span>
            </h1>
            <p className={`text-xs ${theme === 'dark' ? 'text-zinc-400' : 'text-slate-500'}`}>Organizers Dashboard</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Countdown Clock */}
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border ${theme === 'dark' ? 'bg-zinc-950/60 border-zinc-800 text-amber-500' : 'bg-slate-100 border-slate-200 text-amber-600'} font-mono text-sm font-semibold`}>
            <Clock className="w-4 h-4 animate-pulse" />
            <span>{formatTimer(metrics.countdown)}</span>
          </div>

          {/* Theme Toggle */}
          <button 
            onClick={toggleTheme} 
            className={`p-2 rounded-lg border transition-colors ${theme === 'dark' ? 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-yellow-400' : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-600'}`}
            title="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className={`w-64 border-r hidden md:flex flex-col justify-between p-4 ${theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'}`}>
          <div className="space-y-6">
            <nav className="space-y-1">
              <button
                onClick={() => setActiveTab('overview')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'overview' ? (theme === 'dark' ? 'bg-blue-600/10 text-blue-400' : 'bg-blue-50 text-blue-600') : (theme === 'dark' ? 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')}`}
              >
                <ActivityIcon className="w-4 h-4" />
                Overview
              </button>
              <button
                onClick={() => setActiveTab('participants')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'participants' ? (theme === 'dark' ? 'bg-blue-600/10 text-blue-400' : 'bg-blue-50 text-blue-600') : (theme === 'dark' ? 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')}`}
              >
                <Users className="w-4 h-4" />
                Participants
              </button>
              <button
                onClick={() => setActiveTab('submissions')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'submissions' ? (theme === 'dark' ? 'bg-blue-600/10 text-blue-400' : 'bg-blue-50 text-blue-600') : (theme === 'dark' ? 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')}`}
              >
                <FileText className="w-4 h-4" />
                Submissions
              </button>
              <button
                onClick={() => setActiveTab('leaderboard')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'leaderboard' ? (theme === 'dark' ? 'bg-blue-600/10 text-blue-400' : 'bg-blue-50 text-blue-600') : (theme === 'dark' ? 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')}`}
              >
                <Trophy className="w-4 h-4" />
                Leaderboard
              </button>
            </nav>

            <div className="space-y-4">
              <div className={`p-3.5 rounded-xl border ${theme === 'dark' ? 'bg-zinc-950/40 border-zinc-800' : 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold tracking-wider uppercase text-zinc-400">Leaderboard Control</span>
                </div>
                <button
                  onClick={toggleFreeze}
                  className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all border ${isFrozen ? 'bg-amber-600/10 text-amber-500 border-amber-500/20' : 'bg-blue-600 hover:bg-blue-700 text-white border-transparent shadow-sm'}`}
                >
                  {isFrozen ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  {isFrozen ? 'Unfreeze Leaderboard' : 'Freeze Leaderboard'}
                </button>
                <button
                  onClick={exportToCSV}
                  className={`w-full mt-2 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all border ${theme === 'dark' ? 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-zinc-200' : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700 shadow-xs'}`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Leaderboard CSV</span>
                </button>
              </div>

              {undoStack.length > 0 && (
                <button
                  onClick={undoLastRejudge}
                  className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-all border ${theme === 'dark' ? 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-zinc-200' : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700 shadow-xs'}`}
                >
                  <Undo className="w-3.5 h-3.5" />
                  <span>Undo Last Rejudge ({undoStack.length})</span>
                </button>
              )}
            </div>
          </div>

          <div className="text-[10px] text-zinc-500 text-center font-mono">
            Antigravity Control Center v1.0
          </div>
        </aside>

        {/* Content Area */}
        <main className={`flex-1 overflow-y-auto p-6 ${theme === 'dark' ? 'bg-zinc-950' : 'bg-slate-50/50'}`}>
          {/* Quick Metrics Bar */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className={`p-4 rounded-xl border flex items-center justify-between ${theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'} shadow-xs`}>
              <div>
                <p className={`text-xs ${theme === 'dark' ? 'text-zinc-400' : 'text-slate-500'} font-medium`}>Total Participants</p>
                <h3 className="text-2xl font-bold mt-1 tracking-tight">{metrics.totalParticipants}</h3>
              </div>
              <Users className="w-8 h-8 text-blue-500 opacity-80" />
            </div>

            <div className={`p-4 rounded-xl border flex items-center justify-between ${theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'} shadow-xs`}>
              <div>
                <p className={`text-xs ${theme === 'dark' ? 'text-zinc-400' : 'text-slate-500'} font-medium`}>Submissions Logged</p>
                <h3 className="text-2xl font-bold mt-1 tracking-tight">{metrics.totalSubmissions}</h3>
              </div>
              <FileText className="w-8 h-8 text-violet-500 opacity-80" />
            </div>

            <div className={`p-4 rounded-xl border flex items-center justify-between ${theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'} shadow-xs`}>
              <div>
                <p className={`text-xs ${theme === 'dark' ? 'text-zinc-400' : 'text-slate-500'} font-medium`}>Accepted (AC)</p>
                <h3 className="text-2xl font-bold mt-1 text-emerald-500 tracking-tight">{metrics.acceptedSubmissions}</h3>
              </div>
              <CheckCircle className="w-8 h-8 text-emerald-500 opacity-80" />
            </div>

            <div className={`p-4 rounded-xl border flex items-center justify-between ${theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'} shadow-xs`}>
              <div>
                <p className={`text-xs ${theme === 'dark' ? 'text-zinc-400' : 'text-slate-500'} font-medium`}>Acceptance Rate</p>
                <h3 className="text-2xl font-bold mt-1 text-blue-400 tracking-tight">
                  {metrics.totalSubmissions > 0 ? Math.round((metrics.acceptedSubmissions / metrics.totalSubmissions) * 100) : 0}%
                </h3>
              </div>
              <RotateCw className="w-8 h-8 text-blue-400 opacity-80" />
            </div>
          </section>

          {/* Frozen Alert bar */}
          {isFrozen && (
            <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Lock className="w-5 h-5 animate-bounce" />
                <span className="text-sm font-semibold">Leaderboard display frozen 30 mins prior to end. Underlying submissions and scores are still updated in real time.</span>
              </div>
              <button onClick={toggleFreeze} className="text-xs underline font-bold hover:text-amber-400">Unfreeze</button>
            </div>
          )}

          {/* Tab Pages */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              {/* Problem Stats Summary */}
              <div className={`xl:col-span-2 p-6 rounded-2xl border ${theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'} shadow-xs`}>
                <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Flame className="w-5 h-5 text-orange-500" />
                  Problem Set Analytics
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className={`border-b text-xs uppercase tracking-wider ${theme === 'dark' ? 'border-zinc-800 text-zinc-400' : 'border-slate-100 text-slate-500'}`}>
                        <th className="pb-3 pl-2">Problem ID</th>
                        <th className="pb-3">Title</th>
                        <th className="pb-3">Difficulty</th>
                        <th className="pb-3 text-center">Accepted / Total</th>
                        <th className="pb-3 pr-2">Solve Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      {problemStats.map((prob) => (
                        <tr key={prob.id} className={`hover:bg-zinc-500/5 transition-colors`}>
                          <td className="py-3.5 pl-2 font-mono font-bold text-blue-500">{prob.id}</td>
                          <td className="py-3.5 font-medium">{prob.title}</td>
                          <td className="py-3.5">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${prob.difficulty === 'Easy' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10' : prob.difficulty === 'Medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/10' : 'bg-rose-500/10 text-rose-400 border border-rose-500/10'}`}>
                              {prob.difficulty}
                            </span>
                          </td>
                          <td className="py-3.5 text-center font-semibold font-mono">
                            <span className="text-emerald-500">{prob.ac}</span>
                            <span className="text-zinc-500 mx-1">/</span>
                            <span>{prob.total}</span>
                          </td>
                          <td className="py-3.5 pr-2">
                            <div className="flex items-center gap-2">
                              <div className="w-20 bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                                <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${prob.rate}%` }}></div>
                              </div>
                              <span className="text-xs font-mono font-semibold">{prob.rate}%</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Activity Feed */}
              <div className={`p-6 rounded-2xl border flex flex-col ${theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'} shadow-xs`}>
                <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <ActivityIcon className="w-5 h-5 text-violet-500" />
                  Live Activity Feed
                </h2>
                <div className="flex-1 overflow-y-auto space-y-3 max-h-[480px] pr-2">
                  {activities.map((act) => (
                    <div key={act.id} className={`p-3 rounded-lg border text-xs flex gap-3 ${theme === 'dark' ? 'bg-zinc-950/50 border-zinc-800/80' : 'bg-slate-50 border-slate-100'} hover:border-blue-500/20 transition-all`}>
                      <div className="mt-0.5">
                        {act.type === ActivityType.LeaderboardFrozen && <Lock className="w-4 h-4 text-amber-500" />}
                        {act.type === ActivityType.LeaderboardUnfrozen && <Unlock className="w-4 h-4 text-emerald-500" />}
                        {act.type === ActivityType.ParticipantJoined && <Users className="w-4 h-4 text-blue-500" />}
                        {act.type === ActivityType.SubmissionReceived && <FileText className="w-4 h-4 text-zinc-400" />}
                        {act.type === ActivityType.SubmissionRejudged && <RotateCw className="w-4 h-4 text-violet-500 animate-spin" />}
                      </div>
                      <div className="flex-1">
                        <p className={`font-semibold ${theme === 'dark' ? 'text-zinc-200' : 'text-slate-700'}`}>{act.description}</p>
                        <span className="text-[10px] text-zinc-500 font-mono mt-1 block">
                          {new Date(act.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'participants' && (
            <div className={`p-6 rounded-2xl border ${theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'} shadow-xs`}>
              {/* Filters */}
              <div className="flex flex-wrap gap-4 items-center justify-between mb-6 pb-6 border-b border-zinc-800">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search participant..."
                      value={filters.participants.search}
                      onChange={(e) => {
                        setParticipantFilter({ search: e.target.value });
                        setParticipantPage(1);
                      }}
                      className={`pl-9 pr-4 py-1.5 rounded-lg border text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 ${theme === 'dark' ? 'bg-zinc-950 border-zinc-800 text-zinc-100' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <School className="w-4 h-4 text-zinc-400" />
                    <select
                      value={filters.participants.institution}
                      onChange={(e) => {
                        setParticipantFilter({ institution: e.target.value });
                        setParticipantPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg border text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 ${theme === 'dark' ? 'bg-zinc-950 border-zinc-800 text-zinc-100' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                    >
                      {institutionsList.map(inst => (
                        <option key={inst} value={inst}>{inst === 'ALL' ? 'All Institutions' : inst}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-zinc-400">
                    <Filter className="w-4 h-4" />
                    <span>Min Solved:</span>
                    <input
                      type="number"
                      min={0}
                      max={MOCK_PROBLEMS.length}
                      value={filters.participants.minProblems}
                      onChange={(e) => {
                        setParticipantFilter({ minProblems: Number(e.target.value) || 0 });
                        setParticipantPage(1);
                      }}
                      className={`w-14 px-2 py-1 rounded border text-center font-mono ${theme === 'dark' ? 'bg-zinc-950 border-zinc-800 text-zinc-100' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                    />
                  </div>
                </div>

                <div className="text-xs text-zinc-400 font-mono">
                  Showing {processedParticipants.length} participants
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className={`border-b text-xs uppercase tracking-wider ${theme === 'dark' ? 'border-zinc-800 text-zinc-400' : 'border-slate-100 text-slate-500'}`}>
                      <th className="pb-3 pl-2 cursor-pointer select-none" onClick={() => toggleSort('rank')}>
                        Rank {partSortField === 'rank' && (partSortAsc ? '▲' : '▼')}
                      </th>
                      <th className="pb-3 cursor-pointer select-none" onClick={() => toggleSort('name')}>
                        Name {partSortField === 'name' && (partSortAsc ? '▲' : '▼')}
                      </th>
                      <th className="pb-3 hidden md:table-cell">Institution</th>
                      <th className="pb-3 cursor-pointer select-none" onClick={() => toggleSort('solved')}>
                        Solved {partSortField === 'solved' && (partSortAsc ? '▲' : '▼')}
                      </th>
                      <th className="pb-3 cursor-pointer select-none pr-2" onClick={() => toggleSort('penalty')}>
                        Penalty {partSortField === 'penalty' && (partSortAsc ? '▲' : '▼')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {paginatedParticipants.map((p) => (
                      <tr key={p.id} className="hover:bg-zinc-500/5 transition-colors">
                        <td className="py-3.5 pl-2 font-mono font-bold text-zinc-400">#{p.currentRank}</td>
                        <td className="py-3.5 font-medium">{p.name}</td>
                        <td className="py-3.5 text-zinc-400 hidden md:table-cell">{p.institution}</td>
                        <td className="py-3.5 font-bold font-mono text-emerald-500">{p.problemsSolved}</td>
                        <td className="py-3.5 pr-2 font-mono text-zinc-400">{p.penaltyTime} min</td>
                      </tr>
                    ))}
                    {paginatedParticipants.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-zinc-500">
                          No participants match the selected filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination controls */}
              {totalParticipantPages > 1 && (
                <div className="flex items-center justify-between border-t border-zinc-800 mt-6 pt-4">
                  <button
                    disabled={participantPage === 1}
                    onClick={() => setParticipantPage(prev => Math.max(1, prev - 1))}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-800 text-xs font-bold bg-zinc-950 text-zinc-300 disabled:opacity-50 hover:bg-zinc-900 transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Previous
                  </button>
                  <span className="text-xs text-zinc-400 font-mono">
                    Page {participantPage} of {totalParticipantPages}
                  </span>
                  <button
                    disabled={participantPage === totalParticipantPages}
                    onClick={() => setParticipantPage(prev => Math.min(totalParticipantPages, prev + 1))}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-800 text-xs font-bold bg-zinc-950 text-zinc-300 disabled:opacity-50 hover:bg-zinc-900 transition-colors"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'submissions' && (
            <div className={`p-6 rounded-2xl border ${theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'} shadow-xs`}>
              {/* Filters */}
              <div className="flex flex-wrap gap-4 items-center justify-between mb-6 pb-6 border-b border-zinc-800">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search participant..."
                      value={filters.submissions.search}
                      onChange={(e) => setSubmissionFilter({ search: e.target.value })}
                      className={`pl-9 pr-4 py-1.5 rounded-lg border text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 ${theme === 'dark' ? 'bg-zinc-950 border-zinc-800 text-zinc-100' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-zinc-400" />
                    <select
                      value={filters.submissions.verdict}
                      onChange={(e) => setSubmissionFilter({ verdict: e.target.value as Verdict | 'ALL' })}
                      className={`px-3 py-1.5 rounded-lg border text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 ${theme === 'dark' ? 'bg-zinc-950 border-zinc-800 text-zinc-100' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                    >
                      <option value="ALL">All Verdicts</option>
                      {Object.values(Verdict).map(v => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <Hash className="w-4 h-4 text-zinc-400" />
                    <select
                      value={filters.submissions.problemId}
                      onChange={(e) => setSubmissionFilter({ problemId: e.target.value })}
                      className={`px-3 py-1.5 rounded-lg border text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 ${theme === 'dark' ? 'bg-zinc-950 border-zinc-800 text-zinc-100' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                    >
                      <option value="ALL">All Problems</option>
                      {MOCK_PROBLEMS.map(p => (
                        <option key={p.id} value={p.id}>{p.id} ({p.title})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="text-xs text-zinc-400 font-mono">
                  Showing {filteredSubmissions.length} submissions
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto max-h-[500px]">
                <table className="w-full text-left text-sm">
                  <thead className={`sticky top-0 ${theme === 'dark' ? 'bg-zinc-900' : 'bg-white'} z-10`}>
                    <tr className={`border-b text-xs uppercase tracking-wider ${theme === 'dark' ? 'border-zinc-800 text-zinc-400' : 'border-slate-100 text-slate-500'}`}>
                      <th className="pb-3 pl-2 hidden lg:table-cell">ID</th>
                      <th className="pb-3">Participant</th>
                      <th className="pb-3">Problem</th>
                      <th className="pb-3 text-center">Verdict</th>
                      <th className="pb-3 hidden sm:table-cell">Language</th>
                      <th className="pb-3 hidden sm:table-cell">Time</th>
                      <th className="pb-3 pr-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {filteredSubmissions.map((s) => (
                      <tr key={s.id} className="hover:bg-zinc-500/5 transition-colors">
                        <td className="py-3.5 pl-2 font-mono text-zinc-400 text-xs hidden lg:table-cell">{s.id}</td>
                        <td className="py-3.5">
                          <div>
                            <p className="font-semibold text-xs sm:text-sm">{s.participantName}</p>
                            <p className="text-[9px] sm:text-[10px] text-zinc-500 font-mono">{s.participantId}</p>
                          </div>
                        </td>
                        <td className="py-3.5">
                          <span className="font-mono font-bold text-blue-500">{s.problemId}</span>
                        </td>
                        <td className="py-3.5 text-center">
                          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold uppercase tracking-wide">
                            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 sm:px-2 sm:py-1 rounded text-[10px] sm:text-xs font-semibold ${getVerdictStyle(s.verdict)}`}>
                              {getVerdictIcon(s.verdict)}
                              <span className="hidden xs:inline">{s.verdict}</span>
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 text-xs font-semibold font-mono text-zinc-400 hidden sm:table-cell">{s.language}</td>
                        <td className="py-3.5 font-mono text-xs text-zinc-400 hidden sm:table-cell">
                          {new Date(s.submissionTime).toLocaleTimeString()}
                        </td>
                        <td className="py-3.5 pr-2 text-right">
                          <button
                            onClick={() => openRejudgeModal(s)}
                            className="text-xs px-2.5 py-1.5 rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 text-blue-400 font-semibold transition-all hover:border-blue-500/30 flex items-center gap-1 ml-auto"
                          >
                            <RotateCw className="w-3 h-3" />
                            Rejudge
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredSubmissions.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-zinc-500">
                          No submissions logged.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'leaderboard' && (
            <div className="space-y-6">
              {/* Podium display */}
              <section className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end max-w-4xl mx-auto pt-6 pb-2">
                {/* 2nd Place (Silver) */}
                {podium[1] && (
                  <div className={`order-2 md:order-1 p-5 rounded-2xl border text-center flex flex-col items-center justify-between min-h-[180px] relative ${theme === 'dark' ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white border-slate-200'}`}>
                    <div className="w-10 h-10 rounded-full bg-zinc-300 dark:bg-zinc-600 text-zinc-800 dark:text-zinc-100 flex items-center justify-center font-bold font-mono border-2 border-zinc-400/50 shadow-md">2</div>
                    <div className="mt-3">
                      <h4 className="font-bold text-sm truncate max-w-[150px]">{podium[1].name}</h4>
                      <p className="text-[10px] text-zinc-500">{podium[1].institution}</p>
                    </div>
                    <div className="mt-2 text-xs font-mono font-bold text-blue-400">
                      {podium[1].problemsSolved} solved • {podium[1].penaltyTime}m penalty
                    </div>
                  </div>
                )}

                {/* 1st Place (Gold) */}
                {podium[0] && (
                  <div className={`order-1 md:order-2 p-6 rounded-2xl border text-center flex flex-col items-center justify-between min-h-[220px] relative ${theme === 'dark' ? 'bg-zinc-900 border-zinc-700/80 shadow-lg ring-1 ring-yellow-500/20' : 'bg-white border-slate-300 shadow-md'}`}>
                    <div className="absolute -top-6">
                      <Trophy className="w-10 h-10 text-yellow-400 fill-yellow-400/20 animate-bounce" />
                    </div>
                    <div className="w-12 h-12 rounded-full bg-yellow-400 text-yellow-950 flex items-center justify-center font-bold font-mono border-2 border-yellow-300 shadow-md mt-2 text-lg">1</div>
                    <div className="mt-3">
                      <h4 className="font-extrabold text-base truncate max-w-[180px]">{podium[0].name}</h4>
                      <p className="text-[10px] text-zinc-500 font-semibold">{podium[0].institution}</p>
                    </div>
                    <div className="mt-2 text-sm font-mono font-bold text-yellow-400">
                      {podium[0].problemsSolved} solved • {podium[0].penaltyTime}m penalty
                    </div>
                  </div>
                )}

                {/* 3rd Place (Bronze) */}
                {podium[2] && (
                  <div className={`order-3 p-5 rounded-2xl border text-center flex flex-col items-center justify-between min-h-[160px] relative ${theme === 'dark' ? 'bg-zinc-900/60 border-zinc-800' : 'bg-white border-slate-200'}`}>
                    <div className="w-10 h-10 rounded-full bg-amber-700/30 text-amber-500 flex items-center justify-center font-bold font-mono border-2 border-amber-600/30 shadow-md">3</div>
                    <div className="mt-3">
                      <h4 className="font-bold text-sm truncate max-w-[150px]">{podium[2].name}</h4>
                      <p className="text-[10px] text-zinc-500">{podium[2].institution}</p>
                    </div>
                    <div className="mt-2 text-xs font-mono font-bold text-blue-400">
                      {podium[2].problemsSolved} solved • {podium[2].penaltyTime}m penalty
                    </div>
                  </div>
                )}
              </section>

              {/* Remainder Leaderboard Table */}
              <div className={`p-6 rounded-2xl border ${theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'} shadow-xs`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className={`border-b text-xs uppercase tracking-wider ${theme === 'dark' ? 'border-zinc-800 text-zinc-400' : 'border-slate-100 text-slate-500'}`}>
                        <th className="pb-3 pl-2 w-20">Rank</th>
                        <th className="pb-3">Participant</th>
                        <th className="pb-3 hidden md:table-cell">Institution</th>
                        <th className="pb-3">Problems Solved</th>
                        <th className="pb-3 pr-2">Penalty Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      {leaderboardTableData.slice(0, 50).map((p, idx) => (
                        <tr key={p.id} className="hover:bg-zinc-500/5 transition-colors">
                          <td className="py-3.5 pl-2 font-mono font-bold text-zinc-400">#{p.currentRank}</td>
                          <td className="py-3.5 font-medium">{p.name}</td>
                          <td className="py-3.5 text-zinc-400 hidden md:table-cell">{p.institution}</td>
                          <td className="py-3.5 font-bold font-mono text-emerald-500">{p.problemsSolved}</td>
                          <td className="py-3.5 pr-2 font-mono text-zinc-400">{p.penaltyTime} min</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Rejudge Modal Overlay */}
      {rejudgeSubId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-xl ${theme === 'dark' ? 'bg-zinc-900 border-zinc-800 text-zinc-100' : 'bg-white border-slate-200 text-slate-800'}`}>
            <h3 className="text-base font-bold mb-2">Rejudge Submission</h3>
            <p className="text-xs text-zinc-400 mb-4">
              Enter target verdict. Recalculation of solved counts and rankings for participant <span className="font-mono font-bold text-blue-500">{submissions.find(s => s.id === rejudgeSubId)?.participantName}</span> will run automatically.
            </p>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">Select Verdict</label>
                <select
                  value={rejudgeVerdict}
                  onChange={(e) => setRejudgeVerdict(e.target.value as Verdict)}
                  className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 ${theme === 'dark' ? 'bg-zinc-950 border-zinc-800 text-zinc-100' : 'bg-slate-50 border-slate-200 text-slate-800'}`}
                >
                  {Object.values(Verdict).map(v => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3 justify-end pt-2">
                <button
                  onClick={() => setRejudgeSubId(null)}
                  className="px-4 py-2 rounded-lg text-xs font-bold border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 transition-all text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmRejudge}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white transition-all shadow-md"
                >
                  Confirm Rejudge
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
