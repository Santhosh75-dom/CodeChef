export interface Contest {
  id: string;
  name: string;
  status: 'upcoming' | 'live' | 'ended';
  startTime: string;
  endTime: string;
  totalProblems: number;
}

export interface ContestMetrics {
  totalParticipants: number;
  totalSubmissions: number;
  acceptedSubmissions: number;
  rejectedSubmissions: number;
  countdown: number; // in seconds
}

export interface Participant {
  id: string;
  name: string;
  institution: string;
  problemsSolved: number;
  penaltyTime: number; // in minutes
  currentRank: number;
  submissionIds: string[];
}

export enum Verdict {
  Pending = 'Pending',
  Running = 'Running',
  Accepted = 'Accepted',
  WrongAnswer = 'Wrong Answer',
  TimeLimitExceeded = 'Time Limit Exceeded',
  RuntimeError = 'Runtime Error',
}

export interface Submission {
  id: string;
  participantId: string;
  participantName: string;
  problemId: string;
  submissionTime: string; // ISO string
  verdict: Verdict;
  language: string;
  executionTime?: number; // ms
}

export enum ActivityType {
  ParticipantJoined = 'participant_joined',
  SubmissionReceived = 'submission_received',
  SubmissionRejudged = 'submission_rejudged',
  LeaderboardFrozen = 'leaderboard_frozen',
  LeaderboardUnfrozen = 'leaderboard_unfrozen',
}

export interface Activity {
  id: string;
  type: ActivityType;
  description: string;
  timestamp: string; // ISO string
  metadata?: Record<string, any>;
}

export interface Problem {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  tags: string[];
}
