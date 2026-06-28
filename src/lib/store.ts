import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Participant, Submission, Problem, Verdict, Activity, ActivityType, Contest, ContestMetrics } from './types';
import {
  MOCK_PARTICIPANTS,
  MOCK_SUBMISSIONS,
  MOCK_PROBLEMS,
  MOCK_ACTIVITIES,
  CONTEST_START,
  CONTEST_END,
  calculateLiveRanks,
} from '../data/mockData';

interface UndoAction {
  submissionId: string;
  previousVerdict: Verdict;
  participantId: string;
  previousSolved: number;
  previousPenalty: number;
}

interface FilterState {
  participants: {
    search: string;
    institution: string;
    minProblems: number;
    maxProblems: number;
  };
  submissions: {
    search: string;
    verdict: Verdict | 'ALL';
    problemId: string | 'ALL';
  };
}

interface ControlCenterState {
  contest: Contest;
  metrics: ContestMetrics;
  participants: Participant[];
  submissions: Submission[];
  activities: Activity[];
  isFrozen: boolean;
  frozenRankings: Participant[] | null;
  undoStack: UndoAction[];
  theme: 'light' | 'dark';
  activeTab: 'overview' | 'participants' | 'submissions' | 'leaderboard';
  filters: FilterState;

  // Actions
  updateCountdown: () => void;
  toggleFreeze: () => void;
  rejudgeSubmission: (submissionId: string, newVerdict: Verdict) => void;
  undoLastRejudge: () => void;
  setParticipantFilter: (update: Partial<FilterState['participants']>) => void;
  setSubmissionFilter: (update: Partial<FilterState['submissions']>) => void;
  setActiveTab: (tab: ControlCenterState['activeTab']) => void;
  toggleTheme: () => void;
  logActivity: (type: ActivityType, description: string) => void;
}

export const useStore = create<ControlCenterState>()(
  persist(
    (set, get) => {
  // Helper to recalculate single participant solved count and penalty
  const recalculateParticipantScore = (participantId: string, submissions: Submission[]): { solved: number; penalty: number } => {
    const pSubmissions = submissions.filter(s => s.participantId === participantId);
    let solved = 0;
    let penalty = 0;

    MOCK_PROBLEMS.forEach((problem) => {
      const probSubs = pSubmissions
        .filter(s => s.problemId === problem.id)
        .sort((a, b) => new Date(a.submissionTime).getTime() - new Date(b.submissionTime).getTime());
      
      if (probSubs.length === 0) return;

      const firstAcIdx = probSubs.findIndex(s => s.verdict === Verdict.Accepted);
      if (firstAcIdx !== -1) {
        solved++;
        const startMs = new Date(CONTEST_START).getTime();
        const acMs = new Date(probSubs[firstAcIdx].submissionTime).getTime();
        const minsFromStart = Math.max(0, Math.floor((acMs - startMs) / 60000));
        
        penalty += minsFromStart + firstAcIdx * 20;
      }
    });

    return { solved, penalty };
  };

  const initialTotalParticipants = MOCK_PARTICIPANTS.length;
  const initialTotalSubmissions = MOCK_SUBMISSIONS.length;
  const initialAccepted = MOCK_SUBMISSIONS.filter(s => s.verdict === Verdict.Accepted).length;

  return {
    contest: {
      id: 'cc-vit-2026',
      name: 'CodeChef VIT Contest Control Center',
      status: 'live',
      startTime: CONTEST_START,
      endTime: CONTEST_END,
      totalProblems: MOCK_PROBLEMS.length,
    },
    metrics: {
      totalParticipants: initialTotalParticipants,
      totalSubmissions: initialTotalSubmissions,
      acceptedSubmissions: initialAccepted,
      rejectedSubmissions: initialTotalSubmissions - initialAccepted,
      countdown: Math.max(0, Math.floor((new Date(CONTEST_END).getTime() - Date.now()) / 1000)),
    },
    participants: MOCK_PARTICIPANTS,
    submissions: MOCK_SUBMISSIONS,
    activities: MOCK_ACTIVITIES,
    isFrozen: false,
    frozenRankings: null,
    undoStack: [],
    theme: 'dark', // Modern default
    activeTab: 'overview',
    filters: {
      participants: {
        search: '',
        institution: 'ALL',
        minProblems: 0,
        maxProblems: MOCK_PROBLEMS.length,
      },
      submissions: {
        search: '',
        verdict: 'ALL',
        problemId: 'ALL',
      },
    },

    updateCountdown: () => {
      set((state) => {
        const nextCountdown = Math.max(0, state.metrics.countdown - 1);
        return {
          metrics: {
            ...state.metrics,
            countdown: nextCountdown,
          },
          contest: {
            ...state.contest,
            status: nextCountdown === 0 ? 'ended' : 'live',
          },
        };
      });
    },

    toggleFreeze: () => {
      const { isFrozen, participants } = get();
      if (!isFrozen) {
        // Freeze: store currently calculated live rankings snapshot
        const currentRanked = calculateLiveRanks(participants);
        set({
          isFrozen: true,
          frozenRankings: currentRanked,
        });
        get().logActivity(
          ActivityType.LeaderboardFrozen,
          'Leaderboard has been FROZEN. Live rank updates locked.'
        );
      } else {
        // Unfreeze: update to live ranks
        const liveRanked = calculateLiveRanks(participants);
        set({
          isFrozen: false,
          frozenRankings: null,
          participants: liveRanked,
        });
        get().logActivity(
          ActivityType.LeaderboardUnfrozen,
          'Leaderboard has been UNFROZEN. Live rankings recalculated.'
        );
      }
    },

    rejudgeSubmission: (submissionId, newVerdict) => {
      const { submissions, participants, undoStack } = get();
      const subIdx = submissions.findIndex(s => s.id === submissionId);
      if (subIdx === -1) return;

      const submission = submissions[subIdx];
      const oldVerdict = submission.verdict;
      if (oldVerdict === newVerdict) return;

      const participant = participants.find(p => p.id === submission.participantId);
      if (!participant) return;

      // Prepare undo details
      const undoAction: UndoAction = {
        submissionId,
        previousVerdict: oldVerdict,
        participantId: participant.id,
        previousSolved: participant.problemsSolved,
        previousPenalty: participant.penaltyTime,
      };

      // 1. Update submission
      const updatedSubmissions = [...submissions];
      updatedSubmissions[subIdx] = {
        ...submission,
        verdict: newVerdict,
      };

      // 2. Recalculate participant's score
      const newScore = recalculateParticipantScore(participant.id, updatedSubmissions);

      // 3. Update participant roster
      const updatedParticipants = participants.map(p =>
        p.id === participant.id
          ? { ...p, problemsSolved: newScore.solved, penaltyTime: newScore.penalty }
          : p
      );

      // 4. Recalculate rankings (if frozen, underlying list updates, but display rankings remain locked in frozenRankings)
      const rankedParticipants = calculateLiveRanks(updatedParticipants);

      // 5. Update metrics
      const newAccepted = updatedSubmissions.filter(s => s.verdict === Verdict.Accepted).length;
      const totalSubs = updatedSubmissions.length;

      set({
        submissions: updatedSubmissions,
        participants: rankedParticipants,
        undoStack: [undoAction, ...undoStack],
        metrics: {
          ...get().metrics,
          acceptedSubmissions: newAccepted,
          rejectedSubmissions: totalSubs - newAccepted,
        },
      });

      get().logActivity(
        ActivityType.SubmissionRejudged,
        `Submission ${submissionId} for ${submission.participantName} rejudged: ${oldVerdict} ➜ ${newVerdict}`
      );
    },

    undoLastRejudge: () => {
      const { undoStack, submissions, participants } = get();
      if (undoStack.length === 0) return;

      const [actionToRevert, ...remainingStack] = undoStack;
      const { submissionId, previousVerdict, participantId, previousSolved, previousPenalty } = actionToRevert;

      // Revert submission verdict
      const updatedSubmissions = submissions.map(s =>
        s.id === submissionId ? { ...s, verdict: previousVerdict } : s
      );

      // Revert participant score
      const updatedParticipants = participants.map(p =>
        p.id === participantId
          ? { ...p, problemsSolved: previousSolved, penaltyTime: previousPenalty }
          : p
      );

      const rankedParticipants = calculateLiveRanks(updatedParticipants);
      const newAccepted = updatedSubmissions.filter(s => s.verdict === Verdict.Accepted).length;
      const totalSubs = updatedSubmissions.length;

      set({
        submissions: updatedSubmissions,
        participants: rankedParticipants,
        undoStack: remainingStack,
        metrics: {
          ...get().metrics,
          acceptedSubmissions: newAccepted,
          rejectedSubmissions: totalSubs - newAccepted,
        },
      });

      get().logActivity(
        ActivityType.SubmissionRejudged,
        `Undo rejudge action: submission ${submissionId} reverted to ${previousVerdict}`
      );
    },

    setParticipantFilter: (update) => {
      set((state) => ({
        filters: {
          ...state.filters,
          participants: {
            ...state.filters.participants,
            ...update,
          },
        },
      }));
    },

    setSubmissionFilter: (update) => {
      set((state) => ({
        filters: {
          ...state.filters,
          submissions: {
            ...state.filters.submissions,
            ...update,
          },
        },
      }));
    },

    setActiveTab: (tab) => set({ activeTab: tab }),

    toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),

    logActivity: (type, description) => {
      const newActivity: Activity = {
        id: `act_${Math.random().toString(36).substring(2, 9)}`,
        type,
        description,
        timestamp: new Date().toISOString(),
      };
      set((state) => ({
        activities: [newActivity, ...state.activities].slice(0, 50), // Cap at 50 activities
      }));
    },
  };
}, {
  name: 'codechef-control-center-storage',
  partialize: (state) => ({
    theme: state.theme,
    isFrozen: state.isFrozen,
    submissions: state.submissions,
    participants: state.participants,
    activities: state.activities,
    undoStack: state.undoStack,
    frozenRankings: state.frozenRankings,
    metrics: state.metrics,
  }),
})
);
