# CodeChef Control Center – Implementation Timeline & Task Breakdown

**Duration**: 7 days (assuming 4-6 hours/day focused work)  
**Target**: 70% mandatory features + bonus polish

---

## Week Overview

```
DAY 1  → Foundation + Stores + Mock Data (Setup Phase)
DAY 2  → Dashboard Overview + Countdown (Quick Win)
DAY 3  → Participant Management (Table + Search + Sort + Pagination)
DAY 4  → Submission Monitoring (Filtering + Verdicts)
DAY 5  → Leaderboard + Freeze Mode (Complex Logic)
DAY 6  → Rejudge System + Activity Feed (State Cascade)
DAY 7  → Responsive Design + Polish + Deployment (Final Polish)
```

---

## DAY 1: Foundation & Infrastructure (Setup Phase)

### Goal
Get the project structure, stores, and mock data ready. Zero UI, maximum plumbing.

### Tasks

#### 1.1 Project Initialization (30 min)
```bash
npx create-next-app@latest codechef-control-center \
  --typescript \
  --tailwind false \
  --eslint true

cd codechef-control-center
npm install zustand
```

**Outcome**: Repo ready with Next.js + TypeScript + Zustand

#### 1.2 Type Definitions (1 hour)
Create `src/lib/types/`:

**contest.ts**
```typescript
export interface Contest {
  id: string;
  name: string;
  status: 'upcoming' | 'live' | 'ended';
  startTime: Date;
  endTime: Date;
  totalProblems: number;
}

export interface ContestMetrics {
  totalParticipants: number;
  totalSubmissions: number;
  acceptedSubmissions: number;
  rejectedSubmissions: number;
  countdown: number; // in seconds
}
```

**participant.ts**
```typescript
export interface Participant {
  id: string;
  name: string;
  institution: string;
  problemsSolved: number;
  penaltyTime: number; // minutes
  currentRank: number;
  submissionIds: string[];
}
```

**submission.ts**
```typescript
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
  problemId: string;
  submissionTime: Date;
  verdict: Verdict;
  language: string;
  executionTime?: number; // ms
}
```

**activity.ts**
```typescript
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
  timestamp: Date;
  metadata?: Record<string, any>;
}
```

**Outcome**: Strong type foundation for entire project

#### 1.3 Zustand Store Setup (1 hour)
Create `src/stores/`:

**contestStore.ts** (40 lines)
```typescript
import { create } from 'zustand';
import { Contest, ContestMetrics } from '@/lib/types';

interface ContestState extends Contest, ContestMetrics {
  setContestStatus: (status: Contest['status']) => void;
  updateCountdown: () => void;
}

export const useContestStore = create<ContestState>((set) => ({
  id: 'contest-1',
  name: 'CodeChef VIT March 2024',
  status: 'live',
  startTime: new Date('2024-03-15T10:00:00'),
  endTime: new Date('2024-03-15T13:00:00'),
  totalProblems: 10,
  totalParticipants: 150,
  totalSubmissions: 542,
  acceptedSubmissions: 380,
  rejectedSubmissions: 162,
  countdown: 7200,
  
  setContestStatus: (status) => set({ status }),
  updateCountdown: () => set((state) => ({
    countdown: state.countdown - 1,
  })),
}));
```

**participantStore.ts** (60 lines)
```typescript
import { create } from 'zustand';
import { Participant } from '@/lib/types';
import { MOCK_PARTICIPANTS } from '@/data/mock/mockParticipants';

interface ParticipantState {
  participants: Participant[];
  rankedParticipants: Participant[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  recalculateRankings: () => void;
}

export const useParticipantStore = create<ParticipantState>((set, get) => ({
  participants: MOCK_PARTICIPANTS,
  rankedParticipants: [],
  searchTerm: '',
  
  setSearchTerm: (term) => set({ searchTerm: term }),
  
  recalculateRankings: () => {
    const { participants } = get();
    const ranked = [...participants]
      .sort((a, b) => {
        if (b.problemsSolved !== a.problemsSolved) {
          return b.problemsSolved - a.problemsSolved;
        }
        return a.penaltyTime - b.penaltyTime;
      })
      .map((p, idx) => ({ ...p, currentRank: idx + 1 }));
    
    set({ rankedParticipants: ranked });
  },
}));
```

**submissionStore.ts** (50 lines)
**uiStore.ts** (40 lines)
**activityStore.ts** (30 lines)

**Outcome**: 5 working Zustand stores with mock data

#### 1.4 Mock Data Generation (1.5 hours)
Create `src/data/mock/`:

**mockParticipants.ts** (generate 150 realistic participants)
```typescript
export const MOCK_PARTICIPANTS: Participant[] = [
  {
    id: 'p1',
    name: 'Anirudh Kumar',
    institution: 'VIT Chennai',
    problemsSolved: 8,
    penaltyTime: 245,
    currentRank: 0, // Will be updated by ranking engine
    submissionIds: ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'],
  },
  {
    id: 'p2',
    name: 'Priya Sharma',
    institution: 'IIT Delhi',
    problemsSolved: 8,
    penaltyTime: 260,
    currentRank: 0,
    submissionIds: ['s9', 's10', 's11', 's12', 's13', 's14', 's15', 's16'],
  },
  // ... 148 more realistic participants
  // Variety in institutions: VIT, IIT, BITS, NIT, IIIT, private colleges
  // Variety in performance: range from 0 to 10 problems solved
];
```

**mockSubmissions.ts** (generate 500+ realistic submissions)
```typescript
export const MOCK_SUBMISSIONS: Submission[] = [
  {
    id: 's1',
    participantId: 'p1',
    problemId: 'prob1',
    submissionTime: new Date('2024-03-15T10:05:00'),
    verdict: Verdict.Accepted,
    language: 'Python',
    executionTime: 45,
  },
  {
    id: 's2',
    participantId: 'p1',
    problemId: 'prob1',
    submissionTime: new Date('2024-03-15T10:08:00'),
    verdict: Verdict.WrongAnswer,
    language: 'Python',
  },
  // ... realistic submission history
  // Distribution: ~70% Accepted, ~20% Wrong Answer, ~5% TLE, ~5% RE
];
```

**mockProblems.ts**
```typescript
export const MOCK_PROBLEMS: Problem[] = [
  {
    id: 'prob1',
    title: 'Fibonacci Series',
    difficulty: 'Easy',
    tags: ['Math', 'DP'],
  },
  // ... 10-15 problems across difficulties
];
```

**Outcome**: Realistic mock data that supports all test scenarios

#### 1.5 Folder Structure (15 min)
```bash
mkdir -p src/{pages,components,stores,lib,data,styles,hooks}
mkdir -p src/components/{layout,dashboard,participants,submissions,leaderboard,common}
mkdir -p src/lib/{engines,utils,types}
mkdir -p src/data/mock
```

### Deliverables (End of Day 1)
- ✅ Next.js + TypeScript project scaffold
- ✅ 5 Zustand stores initialized
- ✅ 5 TypeScript type files
- ✅ Mock data (150 participants, 500+ submissions, 10 problems)
- ✅ Folder structure complete
- ✅ Git repo with clean commits

### Commits
```
1. "setup: initialize next.js + zustand project"
2. "types: define contest, participant, submission, activity types"
3. "stores: set up zustand stores with mock data"
4. "data: generate realistic mock datasets"
```

---

## DAY 2: Dashboard Overview & Countdown (Quick Win)

### Goal
Build the first visible page. Show contest health at a glance.

### Tasks

#### 2.1 Layout Wrapper (45 min)
`src/components/layout/Layout.tsx`
```typescript
import React from 'react';
import Header from './Header';
import Sidebar from './Sidebar';
import styles from './Layout.module.css';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className={styles.layoutContainer}>
      <Header />
      <div className={styles.mainContent}>
        <Sidebar />
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
};
```

`src/components/layout/Header.tsx`
```typescript
// Logo, contest name, theme toggle
```

`src/components/layout/Sidebar.tsx`
```typescript
// Navigation links: Dashboard, Participants, Submissions, Leaderboard
```

#### 2.2 Contest Countdown Timer Hook (45 min)
`src/hooks/useContestTimer.ts`
```typescript
import { useEffect } from 'react';
import { useContestStore } from '@/stores';

export const useContestTimer = () => {
  const { updateCountdown } = useContestStore();
  
  useEffect(() => {
    const interval = setInterval(() => {
      updateCountdown();
    }, 1000);
    
    return () => clearInterval(interval);
  }, [updateCountdown]);
};
```

#### 2.3 Stats Cards (1 hour)
`src/components/dashboard/StatsCard.tsx`
```typescript
interface StatsCardProps {
  label: string;
  value: number | string;
  icon?: React.ReactNode;
  trend?: 'up' | 'down';
}

export const StatsCard: React.FC<StatsCardProps> = ({ label, value }) => (
  <div className={styles.card}>
    <div className={styles.label}>{label}</div>
    <div className={styles.value}>{value}</div>
  </div>
);
```

`src/components/dashboard/ContestOverview.tsx`
```typescript
export const ContestOverview: React.FC = () => {
  const {
    totalParticipants,
    totalSubmissions,
    acceptedSubmissions,
    rejectedSubmissions,
    status,
    countdown,
  } = useContestStore();
  
  const acceptanceRate = (acceptedSubmissions / totalSubmissions * 100).toFixed(1);
  
  return (
    <div className={styles.overview}>
      <div className={styles.header}>
        <h1>Contest Control Center</h1>
        <div className={styles.statusBadge}>{status.toUpperCase()}</div>
      </div>
      
      <div className={styles.statsGrid}>
        <StatsCard label="Total Participants" value={totalParticipants} />
        <StatsCard label="Total Submissions" value={totalSubmissions} />
        <StatsCard label="Accepted" value={acceptedSubmissions} />
        <StatsCard label="Acceptance Rate" value={`${acceptanceRate}%`} />
      </div>
    </div>
  );
};
```

#### 2.4 Countdown Timer Component (45 min)
`src/components/dashboard/ContestCountdown.tsx`
```typescript
export const ContestCountdown: React.FC = () => {
  const { countdown } = useContestStore();
  useContestTimer();
  
  const hours = Math.floor(countdown / 3600);
  const minutes = Math.floor((countdown % 3600) / 60);
  const seconds = countdown % 60;
  
  return (
    <div className={styles.countdown}>
      <h3>Time Remaining</h3>
      <div className={styles.timer}>
        {hours.toString().padStart(2, '0')}:{minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
      </div>
    </div>
  );
};
```

#### 2.5 Activity Feed (1 hour)
`src/components/dashboard/ActivityFeed.tsx`
```typescript
export const ActivityFeed: React.FC = () => {
  const { activities } = useActivityStore();
  
  // Show last 10 activities in reverse chronological order
  const recentActivities = activities.slice(0, 10);
  
  return (
    <div className={styles.feed}>
      <h3>Recent Activities</h3>
      <ul>
        {recentActivities.map((activity) => (
          <li key={activity.id}>
            <span className={styles.time}>
              {activity.timestamp.toLocaleTimeString()}
            </span>
            <span>{activity.description}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
```

#### 2.6 Dashboard Page (30 min)
`src/pages/index.tsx`
```typescript
import { Layout } from '@/components/layout/Layout';
import { ContestOverview } from '@/components/dashboard/ContestOverview';
import { ContestCountdown } from '@/components/dashboard/ContestCountdown';
import { ActivityFeed } from '@/components/dashboard/ActivityFeed';

export default function Dashboard() {
  return (
    <Layout>
      <ContestOverview />
      <ContestCountdown />
      <ActivityFeed />
    </Layout>
  );
}
```

#### 2.7 Basic Styling (45 min)
`src/styles/globals.css`
```css
:root {
  --color-primary: #2563eb;
  --color-bg: #ffffff;
  --color-text: #1f2937;
  --color-border: #e5e7eb;
  --radius: 0.5rem;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto;
  background: var(--color-bg);
  color: var(--color-text);
}
```

`src/components/layout/Layout.module.css`
```css
.layoutContainer {
  display: flex;
  height: 100vh;
}

.mainContent {
  display: flex;
  flex: 1;
}

.content {
  flex: 1;
  padding: 2rem;
  overflow-y: auto;
}
```

### Deliverables (End of Day 2)
- ✅ Dashboard page visible
- ✅ 4 stats cards showing key metrics
- ✅ Countdown timer (real-time update)
- ✅ Activity feed (mock data)
- ✅ Responsive layout (header, sidebar, main content)
- ✅ Basic dark/light mode toggle

### Commits
```
3. "components: create layout wrapper with header and sidebar"
4. "hooks: implement useContestTimer for countdown"
5. "dashboard: build contest overview with stats cards and countdown"
6. "styles: add global styles and layout css modules"
```

---

## DAY 3: Participant Management (Table + Search + Sort)

### Goal
Build a fully functional participant table with search, sorting, and pagination.

### Tasks

#### 3.1 Ranking Engine (1 hour)
`src/lib/engines/rankingEngine.ts`
```typescript
import { Participant } from '@/lib/types';

export const calculateRankings = (participants: Participant[]): Participant[] => {
  return [...participants]
    .sort((a, b) => {
      // Primary: problems solved (descending)
      if (b.problemsSolved !== a.problemsSolved) {
        return b.problemsSolved - a.problemsSolved;
      }
      // Tiebreaker: penalty time (ascending)
      return a.penaltyTime - b.penaltyTime;
    })
    .map((p, idx) => ({ ...p, currentRank: idx + 1 }));
};
```

Call this in `participantStore` initialization and update method.

#### 3.2 Filter Engine (1 hour)
`src/lib/engines/filterEngine.ts`
```typescript
export interface ParticipantFilters {
  searchTerm: string;
  selectedInstitution: string | null;
  minRank: number | null;
  maxRank: number | null;
  minProblemsSolved: number | null;
}

export const applyParticipantFilters = (
  participants: Participant[],
  filters: ParticipantFilters
): Participant[] => {
  return participants.filter((p) => {
    if (
      filters.searchTerm &&
      !p.name.toLowerCase().includes(filters.searchTerm.toLowerCase())
    ) {
      return false;
    }
    if (
      filters.selectedInstitution &&
      p.institution !== filters.selectedInstitution
    ) {
      return false;
    }
    if (filters.minRank && p.currentRank < filters.minRank) return false;
    if (filters.maxRank && p.currentRank > filters.maxRank) return false;
    if (
      filters.minProblemsSolved &&
      p.problemsSolved < filters.minProblemsSolved
    ) {
      return false;
    }
    return true;
  });
};
```

#### 3.3 Participant Store Enhancement (45 min)
Update `src/stores/participantStore.ts`
```typescript
interface ParticipantState {
  participants: Participant[];
  rankedParticipants: Participant[];
  filteredParticipants: Participant[];
  filters: ParticipantFilters;
  sortBy: 'rank' | 'name' | 'penalty';
  currentPage: number;
  pageSize: number;
  
  setFilters: (filters: ParticipantFilters) => void;
  setSortBy: (field: 'rank' | 'name' | 'penalty') => void;
  setCurrentPage: (page: number) => void;
  recalculateRankings: () => void;
}

export const useParticipantStore = create<ParticipantState>((set, get) => ({
  // ... initialization
  
  setFilters: (filters) => {
    set({ filters });
    const { rankedParticipants } = get();
    const filtered = applyParticipantFilters(rankedParticipants, filters);
    set({ filteredParticipants: filtered, currentPage: 1 });
  },
  
  setSortBy: (field) => {
    const { filteredParticipants } = get();
    let sorted = [...filteredParticipants];
    
    if (field === 'rank') {
      sorted.sort((a, b) => a.currentRank - b.currentRank);
    } else if (field === 'name') {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (field === 'penalty') {
      sorted.sort((a, b) => a.penaltyTime - b.penaltyTime);
    }
    
    set({ filteredParticipants: sorted, sortBy: field, currentPage: 1 });
  },
  
  setCurrentPage: (page) => set({ currentPage: page }),
  
  recalculateRankings: () => {
    const { participants, filters } = get();
    const ranked = calculateRankings(participants);
    const filtered = applyParticipantFilters(ranked, filters);
    set({ participants, rankedParticipants: ranked, filteredParticipants: filtered });
  },
}));
```

#### 3.4 Search & Debounce Hook (30 min)
`src/hooks/useDebounce.ts`
```typescript
import { useEffect, useState } from 'react';

export const useDebounce = <T,>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    
    return () => clearTimeout(handler);
  }, [value, delay]);
  
  return debouncedValue;
};
```

#### 3.5 Participant Table Component (1.5 hours)
`src/components/participants/ParticipantTable.tsx`
```typescript
export const ParticipantTable: React.FC = () => {
  const {
    filteredParticipants,
    currentPage,
    pageSize,
    sortBy,
    setSortBy,
    setCurrentPage,
    setFilters,
  } = useParticipantStore();
  
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  
  useEffect(() => {
    setFilters({ searchTerm: debouncedSearch, ... });
  }, [debouncedSearch]);
  
  const paginatedParticipants = filteredParticipants.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  
  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2>Participants</h2>
        <input
          type="text"
          placeholder="Search by name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className={styles.searchInput}
        />
      </div>
      
      <table className={styles.table}>
        <thead>
          <tr>
            <th onClick={() => setSortBy('rank')}>Rank {sortBy === 'rank' && '↓'}</th>
            <th onClick={() => setSortBy('name')}>Name {sortBy === 'name' && '↓'}</th>
            <th>Institution</th>
            <th>Problems Solved</th>
            <th onClick={() => setSortBy('penalty')}>Penalty {sortBy === 'penalty' && '↓'}</th>
          </tr>
        </thead>
        <tbody>
          {paginatedParticipants.map((p) => (
            <ParticipantRow key={p.id} participant={p} />
          ))}
        </tbody>
      </table>
      
      <Pagination
        currentPage={currentPage}
        totalPages={Math.ceil(filteredParticipants.length / pageSize)}
        onPageChange={setCurrentPage}
      />
    </div>
  );
};
```

`src/components/participants/ParticipantRow.tsx`
```typescript
export const ParticipantRow: React.FC<{ participant: Participant }> = ({
  participant,
}) => (
  <tr className={styles.row}>
    <td className={styles.rank}>{participant.currentRank}</td>
    <td className={styles.name}>{participant.name}</td>
    <td>{participant.institution}</td>
    <td>{participant.problemsSolved}</td>
    <td>{participant.penaltyTime} min</td>
  </tr>
);
```

`src/components/participants/Pagination.tsx`
```typescript
interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
}) => (
  <div className={styles.pagination}>
    <button
      disabled={currentPage === 1}
      onClick={() => onPageChange(currentPage - 1)}
    >
      Previous
    </button>
    <span>
      Page {currentPage} of {totalPages}
    </span>
    <button
      disabled={currentPage === totalPages}
      onClick={() => onPageChange(currentPage + 1)}
    >
      Next
    </button>
  </div>
);
```

#### 3.6 Filter Panel (Optional for Day 3) (45 min)
`src/components/participants/FilterPanel.tsx`
```typescript
export const FilterPanel: React.FC = () => {
  const { filters, setFilters } = useParticipantStore();
  const institutions = [...new Set(useParticipantStore((s) => s.participants.map(p => p.institution)))];
  
  return (
    <div className={styles.filterPanel}>
      <label>
        Min Rank:
        <input
          type="number"
          value={filters.minRank || ''}
          onChange={(e) => setFilters({ ...filters, minRank: e.target.value ? parseInt(e.target.value) : null })}
        />
      </label>
      
      <label>
        Max Rank:
        <input
          type="number"
          value={filters.maxRank || ''}
          onChange={(e) => setFilters({ ...filters, maxRank: e.target.value ? parseInt(e.target.value) : null })}
        />
      </label>
      
      <label>
        Institution:
        <select value={filters.selectedInstitution || ''} onChange={(e) => setFilters({ ...filters, selectedInstitution: e.target.value || null })}>
          <option value="">All</option>
          {institutions.map((inst) => (
            <option key={inst} value={inst}>{inst}</option>
          ))}
        </select>
      </label>
    </div>
  );
};
```

#### 3.7 Participants Page (30 min)
`src/pages/participants.tsx`
```typescript
export default function Participants() {
  return (
    <Layout>
      <FilterPanel />
      <ParticipantTable />
    </Layout>
  );
}
```

### Deliverables (End of Day 3)
- ✅ Participant table with 5 columns
- ✅ Search by name (debounced)
- ✅ Sort by rank, name, penalty time
- ✅ Pagination (10 rows per page)
- ✅ Multi-level filters (rank range, institution)
- ✅ Ranking engine (working, tested)

### Commits
```
7. "lib/engines: implement ranking and filter engines"
8. "stores: enhance participant store with filtering and pagination"
9. "hooks: add useDebounce hook for search optimization"
10. "components/participants: build participant table with search, sort, pagination"
```

---

## DAY 4: Submission Monitoring System (Filtering + Verdicts)

### Goal
Build submission table with verdict filtering and search.

### Tasks

#### 4.1 Submission Store Enhancement (45 min)
`src/stores/submissionStore.ts`
```typescript
interface SubmissionState {
  submissions: Submission[];
  filteredSubmissions: Submission[];
  filters: {
    verdict: Verdict | 'ALL';
    problemId: string | null;
    participantId: string | null;
    searchTerm: string;
  };
  
  setVerdictFilter: (verdict: Verdict | 'ALL') => void;
  setProblemFilter: (problemId: string | null) => void;
  setParticipantFilter: (participantId: string | null) => void;
  setSearchFilter: (term: string) => void;
  updateSubmissionVerdict: (submissionId: string, newVerdict: Verdict) => void;
}

export const useSubmissionStore = create<SubmissionState>((set, get) => ({
  submissions: MOCK_SUBMISSIONS,
  filteredSubmissions: MOCK_SUBMISSIONS,
  filters: { verdict: 'ALL', problemId: null, participantId: null, searchTerm: '' },
  
  setVerdictFilter: (verdict) => {
    set((state) => {
      const filtered = applySubmissionFilters(state.submissions, {
        ...state.filters,
        verdict,
      });
      return { filters: { ...state.filters, verdict }, filteredSubmissions: filtered };
    });
  },
  
  setSearchFilter: (term) => {
    set((state) => {
      const filtered = applySubmissionFilters(state.submissions, {
        ...state.filters,
        searchTerm: term,
      });
      return { filters: { ...state.filters, searchTerm: term }, filteredSubmissions: filtered };
    });
  },
  
  updateSubmissionVerdict: (submissionId, newVerdict) => {
    set((state) => {
      const updated = state.submissions.map((s) =>
        s.id === submissionId ? { ...s, verdict: newVerdict } : s
      );
      return { submissions: updated };
    });
    
    // Trigger ranking recalculation
    useParticipantStore.getState().recalculateRankings();
    
    // Log activity
    useActivityStore.getState().logActivity(
      ActivityType.SubmissionRejudged,
      `Submission ${submissionId} verdict changed to ${newVerdict}`,
      new Date()
    );
  },
}));
```

#### 4.2 Submission Filter Engine (30 min)
`src/lib/engines/submissionFilterEngine.ts`
```typescript
export const applySubmissionFilters = (
  submissions: Submission[],
  filters: SubmissionFilters
): Submission[] => {
  return submissions.filter((s) => {
    if (filters.verdict !== 'ALL' && s.verdict !== filters.verdict) return false;
    if (filters.problemId && s.problemId !== filters.problemId) return false;
    if (filters.participantId && s.participantId !== filters.participantId) return false;
    if (
      filters.searchTerm &&
      !s.participantId.toLowerCase().includes(filters.searchTerm.toLowerCase())
    ) {
      return false;
    }
    return true;
  });
};
```

#### 4.3 Verdict Badge Component (30 min)
`src/components/submissions/VerdictBadge.tsx`
```typescript
const VERDICT_COLORS: Record<Verdict, string> = {
  [Verdict.Accepted]: '#10b981',
  [Verdict.WrongAnswer]: '#ef4444',
  [Verdict.TimeLimitExceeded]: '#f59e0b',
  [Verdict.RuntimeError]: '#8b5cf6',
  [Verdict.Pending]: '#6b7280',
  [Verdict.Running]: '#3b82f6',
};

export const VerdictBadge: React.FC<{ verdict: Verdict }> = ({ verdict }) => (
  <span
    className={styles.badge}
    style={{ backgroundColor: VERDICT_COLORS[verdict] }}
  >
    {verdict}
  </span>
);
```

#### 4.4 Submission Table (1.5 hours)
`src/components/submissions/SubmissionTable.tsx`
```typescript
export const SubmissionTable: React.FC = () => {
  const {
    filteredSubmissions,
    setVerdictFilter,
    setProblemFilter,
    setParticipantFilter,
    filters,
  } = useSubmissionStore();
  
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  
  useEffect(() => {
    setParticipantFilter(debouncedSearch ? debouncedSearch : null);
  }, [debouncedSearch]);
  
  const problems = [...new Set(useSubmissionStore((s) => s.submissions.map(sub => sub.problemId)))];
  
  return (
    <div className={styles.container}>
      <div className={styles.filters}>
        <select value={filters.verdict} onChange={(e) => setVerdictFilter(e.target.value as Verdict)}>
          <option value="ALL">All Verdicts</option>
          <option value={Verdict.Accepted}>Accepted</option>
          <option value={Verdict.WrongAnswer}>Wrong Answer</option>
          <option value={Verdict.TimeLimitExceeded}>TLE</option>
          <option value={Verdict.RuntimeError}>Runtime Error</option>
        </select>
        
        <select value={filters.problemId || ''} onChange={(e) => setProblemFilter(e.target.value || null)}>
          <option value="">All Problems</option>
          {problems.map((id) => (
            <option key={id} value={id}>{id}</option>
          ))}
        </select>
        
        <input
          type="text"
          placeholder="Search participant..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Participant</th>
            <th>Problem</th>
            <th>Submission Time</th>
            <th>Verdict</th>
            <th>Language</th>
          </tr>
        </thead>
        <tbody>
          {filteredSubmissions.map((s) => (
            <SubmissionRow key={s.id} submission={s} />
          ))}
        </tbody>
      </table>
    </div>
  );
};
```

`src/components/submissions/SubmissionRow.tsx`
```typescript
export const SubmissionRow: React.FC<{ submission: Submission }> = ({
  submission,
}) => (
  <tr className={styles.row}>
    <td>{submission.participantId}</td>
    <td>{submission.problemId}</td>
    <td>{submission.submissionTime.toLocaleTimeString()}</td>
    <td>
      <VerdictBadge verdict={submission.verdict} />
    </td>
    <td>{submission.language}</td>
  </tr>
);
```

#### 4.5 Submissions Page (30 min)
`src/pages/submissions.tsx`
```typescript
export default function Submissions() {
  return (
    <Layout>
      <SubmissionTable />
    </Layout>
  );
}
```

### Deliverables (End of Day 4)
- ✅ Submission table with 5 columns
- ✅ Verdict badge with color coding
- ✅ Filter by verdict (dropdown)
- ✅ Filter by problem (dropdown)
- ✅ Search by participant name (debounced)
- ✅ Combined filtering works

### Commits
```
11. "stores: enhance submission store with filtering"
12. "lib/engines: add submission filter engine"
13. "components/submissions: build submission table with filters"
```

---

## DAY 5: Dynamic Leaderboard + Freeze Mode (Complex Logic)

### Goal
Build the leaderboard with real-time ranking updates and freeze mode toggle.

### Tasks

#### 5.1 Freeze Mode in UI Store (20 min)
`src/stores/uiStore.ts`
```typescript
interface UIState {
  isFrozen: boolean;
  activeTab: 'overview' | 'submissions' | 'leaderboard' | 'participants';
  
  toggleFreeze: () => void;
  setActiveTab: (tab) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isFrozen: false,
  activeTab: 'overview',
  
  toggleFreeze: () => set((state) => ({
    isFrozen: !state.isFrozen,
    // Log activity
  })),
  
  setActiveTab: (tab) => set({ activeTab: tab }),
}));
```

#### 5.2 Leaderboard Logic (1 hour)
`src/lib/engines/leaderboardEngine.ts`
```typescript
export const getDisplayedLeaderboard = (
  rankedParticipants: Participant[],
  isFrozen: boolean
): Participant[] => {
  if (isFrozen) {
    // Return snapshot from before freeze was applied
    // (In real app, store this snapshot when freeze toggles)
    return rankedParticipants;
  }
  // Return current ranked data
  return rankedParticipants;
};
```

#### 5.3 Leaderboard Table (1.5 hours)
`src/components/leaderboard/LeaderboardTable.tsx`
```typescript
export const LeaderboardTable: React.FC = () => {
  const { rankedParticipants, recalculateRankings } = useParticipantStore();
  const { isFrozen, toggleFreeze } = useUIStore();
  const { submissions } = useSubmissionStore();
  
  // Freeze mode: store snapshot when toggling
  const [frozenSnapshot, setFrozenSnapshot] = useState<Participant[] | null>(null);
  
  const handleFreeze = () => {
    if (!isFrozen) {
      setFrozenSnapshot([...rankedParticipants]);
    } else {
      setFrozenSnapshot(null);
      recalculateRankings();
    }
    toggleFreeze();
  };
  
  const displayedLeaderboard = isFrozen && frozenSnapshot ? frozenSnapshot : rankedParticipants;
  
  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2>Live Leaderboard</h2>
        <button
          className={`${styles.freezeBtn} ${isFrozen ? styles.frozen : ''}`}
          onClick={handleFreeze}
        >
          {isFrozen ? '🔒 Frozen' : '👁️ Live'}
        </button>
      </div>
      
      {isFrozen && (
        <div className={styles.freezeNotice}>
          Leaderboard is frozen. Submissions are still being received.
        </div>
      )}
      
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Rank</th>
            <th>Participant</th>
            <th>Problems Solved</th>
            <th>Penalty Time</th>
          </tr>
        </thead>
        <tbody>
          {displayedLeaderboard.slice(0, 50).map((p) => (
            <LeaderboardRow key={p.id} participant={p} rank={p.currentRank} />
          ))}
        </tbody>
      </table>
    </div>
  );
};
```

`src/components/leaderboard/LeaderboardRow.tsx`
```typescript
export const LeaderboardRow: React.FC<{ participant: Participant; rank: number }> = ({
  participant,
  rank,
}) => (
  <tr className={styles.row}>
    <td className={styles.rank}>
      <span className={styles.rankBadge}>{rank}</span>
    </td>
    <td>{participant.name}</td>
    <td>{participant.problemsSolved}</td>
    <td>{participant.penaltyTime} min</td>
  </tr>
);
```

#### 5.4 Leaderboard Page (30 min)
`src/pages/leaderboard.tsx`
```typescript
export default function Leaderboard() {
  return (
    <Layout>
      <LeaderboardTable />
    </Layout>
  );
}
```

### Deliverables (End of Day 5)
- ✅ Leaderboard table with rank, name, problems, penalty
- ✅ Freeze/Unfreeze toggle button
- ✅ During freeze: submissions log, ranks don't update
- ✅ After unfreeze: rankings recalculate
- ✅ Freeze notice displayed when active

### Commits
```
14. "stores/ui: add freeze mode state"
15. "lib/engines: implement leaderboard display logic with freeze"
16. "components/leaderboard: build leaderboard table with freeze mode"
```

---

## DAY 6: Rejudge System + Activity Feed

### Goal
Implement rejudge cascade logic and complete activity logging.

### Tasks

#### 6.1 Rejudge Manager (1 hour)
`src/lib/engines/rejudgeManager.ts`
```typescript
export interface RejudgeResult {
  success: boolean;
  updatedParticipant: Participant | null;
  error: string | null;
}

export const rejudgeSubmission = (
  submissionId: string,
  newVerdict: Verdict,
  submissionStore,
  participantStore,
  activityStore
): RejudgeResult => {
  try {
    // 1. Update submission verdict
    submissionStore.updateSubmissionVerdict(submissionId, newVerdict);
    
    // 2. Recalculate participant score
    // (Get participant from submission, update problems solved)
    const submission = submissionStore.getSubmission(submissionId);
    const oldVerdict = submission.verdict;
    
    const isNewlyAccepted = oldVerdict !== Verdict.Accepted && newVerdict === Verdict.Accepted;
    const isNoLongerAccepted = oldVerdict === Verdict.Accepted && newVerdict !== Verdict.Accepted;
    
    let problemsSolvedDelta = 0;
    if (isNewlyAccepted) problemsSolvedDelta = +1;
    if (isNoLongerAccepted) problemsSolvedDelta = -1;
    
    participantStore.updateParticipantScore(submission.participantId, problemsSolvedDelta);
    
    // 3. Recalculate rankings
    if (!useUIStore.getState().isFrozen) {
      participantStore.recalculateRankings();
    }
    
    // 4. Log activity
    activityStore.logActivity(
      ActivityType.SubmissionRejudged,
      `Submission rejudged: ${oldVerdict} → ${newVerdict}`,
      new Date()
    );
    
    return { success: true, updatedParticipant: null, error: null };
  } catch (error) {
    return { success: false, updatedParticipant: null, error: error.message };
  }
};
```

#### 6.2 Rejudge Modal (1 hour)
`src/components/submissions/RejudgeModal.tsx`
```typescript
interface RejudgeModalProps {
  submissionId: string;
  currentVerdict: Verdict;
  onClose: () => void;
  onConfirm: (newVerdict: Verdict) => void;
}

export const RejudgeModal: React.FC<RejudgeModalProps> = ({
  submissionId,
  currentVerdict,
  onClose,
  onConfirm,
}) => {
  const [newVerdict, setNewVerdict] = useState<Verdict>(currentVerdict);
  
  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h3>Rejudge Submission</h3>
        <p>Current Verdict: {currentVerdict}</p>
        
        <label>
          New Verdict:
          <select value={newVerdict} onChange={(e) => setNewVerdict(e.target.value as Verdict)}>
            <option value={Verdict.Accepted}>Accepted</option>
            <option value={Verdict.WrongAnswer}>Wrong Answer</option>
            <option value={Verdict.TimeLimitExceeded}>Time Limit Exceeded</option>
            <option value={Verdict.RuntimeError}>Runtime Error</option>
          </select>
        </label>
        
        <div className={styles.actions}>
          <button onClick={() => onConfirm(newVerdict)}>Confirm</button>
          <button onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
};
```

#### 6.3 Rejudge in Submission Row (45 min)
`src/components/submissions/SubmissionRow.tsx` (Updated)
```typescript
export const SubmissionRow: React.FC<{ submission: Submission }> = ({
  submission,
}) => {
  const [showRejudgeModal, setShowRejudgeModal] = useState(false);
  const { updateSubmissionVerdict } = useSubmissionStore();
  const { recalculateRankings, updateParticipantScore } = useParticipantStore();
  const { isFrozen } = useUIStore();
  
  const handleRejudge = (newVerdict: Verdict) => {
    const oldVerdict = submission.verdict;
    
    // Update verdict
    updateSubmissionVerdict(submission.id, newVerdict);
    
    // Update participant score
    const isNewlyAccepted = oldVerdict !== Verdict.Accepted && newVerdict === Verdict.Accepted;
    const isNoLongerAccepted = oldVerdict === Verdict.Accepted && newVerdict !== Verdict.Accepted;
    
    if (isNewlyAccepted || isNoLongerAccepted) {
      updateParticipantScore(submission.participantId, isNewlyAccepted ? 1 : -1);
    }
    
    // Recalculate rankings if not frozen
    if (!isFrozen) {
      recalculateRankings();
    }
    
    setShowRejudgeModal(false);
  };
  
  return (
    <>
      <tr className={styles.row}>
        <td>{submission.participantId}</td>
        <td>{submission.problemId}</td>
        <td>{submission.submissionTime.toLocaleTimeString()}</td>
        <td onClick={() => setShowRejudgeModal(true)} className={styles.verdictClickable}>
          <VerdictBadge verdict={submission.verdict} />
        </td>
        <td>{submission.language}</td>
      </tr>
      
      {showRejudgeModal && (
        <RejudgeModal
          submissionId={submission.id}
          currentVerdict={submission.verdict}
          onClose={() => setShowRejudgeModal(false)}
          onConfirm={handleRejudge}
        />
      )}
    </>
  );
};
```

#### 6.4 Activity Store Enhancement (30 min)
`src/stores/activityStore.ts`
```typescript
interface ActivityState {
  activities: Activity[];
  
  logActivity: (type: ActivityType, description: string, timestamp: Date) => void;
  clearActivities: () => void;
}

export const useActivityStore = create<ActivityState>((set) => ({
  activities: [],
  
  logActivity: (type, description, timestamp) => {
    set((state) => ({
      activities: [
        {
          id: Math.random().toString(36).substr(2, 9),
          type,
          description,
          timestamp,
        },
        ...state.activities,
      ],
    }));
  },
  
  clearActivities: () => set({ activities: [] }),
}));
```

#### 6.5 Activity Feed Enhancement (30 min)
`src/components/dashboard/ActivityFeed.tsx` (Updated)
```typescript
export const ActivityFeed: React.FC = () => {
  const { activities } = useActivityStore();
  
  const getActivityIcon = (type: ActivityType) => {
    switch (type) {
      case ActivityType.ParticipantJoined:
        return '👤';
      case ActivityType.SubmissionReceived:
        return '📝';
      case ActivityType.SubmissionRejudged:
        return '🔄';
      case ActivityType.LeaderboardFrozen:
        return '🔒';
      case ActivityType.LeaderboardUnfrozen:
        return '👁️';
      default:
        return '📌';
    }
  };
  
  return (
    <div className={styles.feed}>
      <h3>Recent Activities (Last 15)</h3>
      <div className={styles.list}>
        {activities.slice(0, 15).map((activity) => (
          <div key={activity.id} className={styles.item}>
            <span className={styles.icon}>{getActivityIcon(activity.type)}</span>
            <span className={styles.description}>{activity.description}</span>
            <span className={styles.time}>
              {activity.timestamp.toLocaleTimeString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
```

### Deliverables (End of Day 6)
- ✅ Click verdict cell → rejudge modal
- ✅ Rejudge: problem count updates, rank recalculates
- ✅ Activity feed logs rejudge events
- ✅ Freeze mode: rejudge updates scores but not ranks
- ✅ Cascade logic working end-to-end

### Commits
```
17. "lib/engines: implement rejudge cascade logic"
18. "components/submissions: add rejudge modal and verdict click handler"
19. "stores/activity: enhance activity logging"
20. "components/dashboard: improve activity feed with icons"
```

---

## DAY 7: Responsive Design + Polish + Deployment

### Goal
Make everything responsive, accessible, and deploy.

### Tasks

#### 7.1 Responsive CSS Modules (2 hours)

`src/styles/responsive.css`
```css
/* Mobile: 320px - 640px */
@media (max-width: 640px) {
  .container {
    padding: 1rem;
  }
  
  table {
    display: block;
    overflow-x: auto;
  }
  
  .sidebar {
    position: absolute;
    left: -250px;
    width: 250px;
    transition: left 0.3s;
  }
  
  .sidebar.open {
    left: 0;
  }
  
  .statsGrid {
    grid-template-columns: 1fr;
  }
}

/* Tablet: 640px - 1024px */
@media (min-width: 640px) and (max-width: 1024px) {
  .statsGrid {
    grid-template-columns: 1fr 1fr;
  }
  
  table {
    font-size: 0.875rem;
  }
}

/* Desktop: 1024px+ */
@media (min-width: 1024px) {
  .statsGrid {
    grid-template-columns: repeat(4, 1fr);
  }
  
  .sidebar {
    position: static;
  }
}
```

#### 7.2 Accessibility Audit (1.5 hours)
- [ ] Add ARIA labels to all buttons
- [ ] Semantic HTML (`<table>`, `<nav>`, `<main>`)
- [ ] Color contrast checked (4.5:1 minimum)
- [ ] Keyboard navigation tested (Tab, Enter, Escape)
- [ ] Focus states visible
- [ ] Form labels properly associated
- [ ] Skip-to-main-content link added

Example:
```typescript
<button
  aria-label="Rejudge this submission"
  onClick={() => setShowRejudgeModal(true)}
  className={styles.verdictClickable}
>
  <VerdictBadge verdict={submission.verdict} />
</button>
```

#### 7.3 Dark Mode Implementation (45 min)
`src/styles/globals.css` (Updated)
```css
:root {
  --color-bg: #ffffff;
  --color-text: #1f2937;
  --color-border: #e5e7eb;
  --color-primary: #2563eb;
}

[data-theme='dark'] {
  --color-bg: #1f2937;
  --color-text: #f3f4f6;
  --color-border: #374151;
}

body {
  background: var(--color-bg);
  color: var(--color-text);
  transition: background 0.3s, color 0.3s;
}
```

`src/components/layout/ThemeToggle.tsx`
```typescript
export const ThemeToggle: React.FC = () => {
  const [theme, setTheme] = useState('light');
  
  useEffect(() => {
    const saved = localStorage.getItem('theme') || 'light';
    setTheme(saved);
    document.documentElement.setAttribute('data-theme', saved);
  }, []);
  
  const toggle = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };
  
  return (
    <button onClick={toggle} aria-label="Toggle theme">
      {theme === 'light' ? '🌙' : '☀️'}
    </button>
  );
};
```

#### 7.4 CSV Export (30 min)
`src/lib/utils/csvExporter.ts`
```typescript
export const exportLeaderboardCSV = (participants: Participant[]) => {
  const rows = [
    ['Rank', 'Name', 'Institution', 'Problems Solved', 'Penalty Time'],
    ...participants.map((p) => [
      p.currentRank,
      p.name,
      p.institution,
      p.problemsSolved,
      p.penaltyTime,
    ]),
  ];
  
  const csv = rows.map((row) => row.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `leaderboard_${new Date().toISOString()}.csv`;
  a.click();
};
```

Add to leaderboard:
```typescript
<button onClick={() => exportLeaderboardCSV(rankedParticipants)}>
  📥 Export CSV
</button>
```

#### 7.5 Local Storage Persistence (45 min)
`src/hooks/useLocalStorage.ts`
```typescript
export const useLocalStorage = <T,>(key: string, initialValue: T) => {
  const [value, setValue] = useState<T>(() => {
    const item = typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
    return item ? JSON.parse(item) : initialValue;
  });
  
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  }, [value, key]);
  
  return [value, setValue] as const;
};
```

Use in stores (example):
```typescript
const [isFrozen, setIsFrozen] = useLocalStorage('frozen', false);
```

#### 7.6 Testing (30 min)
```bash
# Manual testing checklist
- [ ] Mobile (375px): sidebar hamburger works, text readable
- [ ] Tablet (768px): grid layout displays correctly
- [ ] Desktop (1440px): full layout visible
- [ ] Dark mode: colors contrast properly
- [ ] Keyboard: Tab through all elements, Enter/Space works
- [ ] Rejudge: problem count + rank update correctly
- [ ] Freeze: submissions log, ranks don't update
- [ ] CSV export: file downloads with correct data
- [ ] Local storage: refresh page, state persists
```

#### 7.7 Deploy to Vercel (30 min)
```bash
# Create .gitignore
echo "node_modules\n.next\n.env.local" > .gitignore

# Commit everything
git add .
git commit -m "feat: add responsive design, dark mode, CSV export, persistence"

# Push to GitHub
git push origin main

# Vercel automatically deploys
# Visit: https://your-repo.vercel.app
```

#### 7.8 README & Screenshots (1 hour)

Create comprehensive README with:
- Project overview
- Tech stack details
- Folder structure with explanations
- State management architecture
- Key design decisions
- Feature checklist
- Assumptions
- Local setup instructions
- Deployment link
- Contact information

Include screenshots:
1. Dashboard overview
2. Participant table with filters
3. Submission monitoring
4. Leaderboard with freeze button
5. Rejudge modal
6. Activity feed
7. Dark mode

### Deliverables (End of Day 7)
- ✅ Responsive design (mobile, tablet, desktop)
- ✅ Accessibility (WCAG AA, keyboard navigation)
- ✅ Dark/Light mode toggle with persistence
- ✅ CSV export of leaderboard
- ✅ Local storage persistence
- ✅ Deployed on Vercel
- ✅ Comprehensive README
- ✅ Clean Git history

### Commits
```
21. "styles: add responsive CSS with mobile-first breakpoints"
22. "a11y: improve accessibility (ARIA, semantic HTML, focus)"
23. "feat: add dark mode toggle with persistence"
24. "feat: add leaderboard CSV export"
25. "feat: persist state using localStorage"
26. "docs: write comprehensive README with screenshots"
27. "deploy: push to Vercel for live deployment"
```

---

## Feature Completion Checklist

### Mandatory (70% + Interview Pass)
- [x] Contest Overview Dashboard
- [x] Participant Management (search, sort, pagination)
- [x] Submission Monitoring (verdict filtering)
- [x] Dynamic Leaderboard with real-time ranking
- [x] Leaderboard Freeze Mode
- [x] Rejudge System with verdict changes
- [x] Activity Feed (reverse chronological)
- [x] Responsive Design (mobile-first)

### Should Have (Next 20%)
- [x] Multi-level Filtering (rank + institution + problems)
- [x] Dark/Light Mode
- [x] CSV Export

### Nice to Have (Bonus 10%)
- [ ] Drag-and-drop widgets
- [ ] Keyboard shortcuts
- [ ] Optimistic UI updates
- [ ] Undo last rejudge

---

## Git Commit Strategy

Keep commits atomic and meaningful:

```bash
git log --oneline

# Expected ~27 commits
1. setup: initialize next.js + zustand project
2. types: define contest, participant, submission, activity types
3. stores: set up zustand stores with mock data
4. data: generate realistic mock datasets
5. components: create layout wrapper with header and sidebar
6. hooks: implement useContestTimer for countdown
7. dashboard: build contest overview with stats cards and countdown
8. styles: add global styles and layout css modules
9. lib/engines: implement ranking and filter engines
10. stores: enhance participant store with filtering and pagination
... (and so on)
```

Each commit should be:
- Small and focused (one feature per commit)
- Have a meaningful message (`feat:`, `fix:`, `refactor:`, `docs:`)
- Be runnable (project should work after each commit)

---

## Success Metrics

By Day 7, you should have:

✅ **All 70% mandatory features working without bugs**  
✅ **Clean code following React best practices**  
✅ **Responsive design tested on 3+ screen sizes**  
✅ **Accessible (WCAG AA, keyboard navigation)**  
✅ **Deployed on Vercel with live URL**  
✅ **Comprehensive README with setup + architecture**  
✅ **Clean Git history (20+ meaningful commits)**  
✅ **Interview-ready talking points memorized**  

---

## Interview Talking Points

When they ask "Walk us through your architecture":

1. **Separation of Concerns**:
   - "I have 5 Zustand stores: contest, participant, submission, UI, activity. Each has a single responsibility."

2. **State Management**:
   - "Zustand is lightweight but powerful. Actions in one store can trigger cascades in others (e.g., rejudge updates scores, then rankings)."

3. **Ranking Logic**:
   - "Ranking is a pure function: sort by problems solved (primary), then penalty time (tiebreaker). Called when submissions change or freeze toggles."

4. **Freeze Mode**:
   - "I store a snapshot of rankings when freezing. Submissions still log, but ranking display doesn't update until unfreeze, when recalculation happens."

5. **Responsive Design**:
   - "Mobile-first approach: cards on mobile, grids on tablet, full tables on desktop. Tested at 375px, 768px, 1440px."

6. **Performance**:
   - "React.memo for table rows, useMemo for expensive calculations, debounced search input. Mock data loads instantly—no waterfall."

7. **Testability**:
   - "Ranking and filter engines are pure functions—easily tested. Mock data decouples frontend from backend."

8. **What You'd Do Differently**:
   - "With more time: real API integration, unit tests, E2E tests with Cypress, error boundaries, optimistic updates, undo stack for rejudges."

---

## Good luck! 🚀

You've got this. The key to nailing the interview:

1. **Build systematically** (don't jump around)
2. **Focus on logic** (ranking, filtering, cascades)
3. **Polish responsiveness** (mobile-first wins interviews)
4. **Clean code** (professionals care about maintainability)
5. **Explain your choices** (why Zustand? Why this component structure?)

Go build something awesome! 💪
