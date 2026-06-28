# CodeChef Contest Control Center – Execution Architecture & PRD

**Project**: CodeChef VIT – Contest Control Center Frontend  
**Role**: Full-Stack Developer (Frontend Focus)  
**Duration**: Recruitment Assignment  
**Tech Stack**: React.js, Next.js, State Management (Zustand), CSS-in-JS, Mock Data Layer  

---

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Product Requirements Document (PRD)](#product-requirements-document)
3. [Architecture Overview](#architecture-overview)
4. [State Management Strategy](#state-management-strategy)
5. [Component Hierarchy](#component-hierarchy)
6. [Data Flow & Mock Layer](#data-flow--mock-layer)
7. [Feature Implementation Roadmap](#feature-implementation-roadmap)
8. [Technical Decisions & Trade-offs](#technical-decisions--trade-offs)
9. [Responsive Design Strategy](#responsive-design-strategy)
10. [Accessibility & Performance](#accessibility--performance)
11. [Deployment & Testing](#deployment--testing)

---

## Executive Summary

The **CodeChef Contest Control Center** is an organizer-facing dashboard built to handle real-time contest monitoring with dynamic state updates, complex filtering logic, and instant leaderboard recalculation. This is not a static data display tool—it's a **state-driven application** that prioritizes:

- **Dynamic computation** (ranking algorithms, penalty calculations)
- **Complex interactions** (multi-level filtering, rejudge cascades, freeze mode)
- **Responsive updates** (leaderboard recalculation, activity feed)
- **Scalability** (component reusability, mock data extensibility)

The architecture follows **separation of concerns**, with a clear boundary between UI, state management, and data logic. This approach ensures the application can evolve from mock data to a real backend without significant refactoring.

---

## Product Requirements Document

### Vision
Create a **control center** for contest organizers that provides real-time visibility into contest metrics, participant progress, submission health, and enables rapid administrative actions (rejudging, leaderboard freezing).

### User Personas
- **Primary**: Contest Organizers (1-5 people managing the event)
- **Secondary**: Technical Admins (troubleshooting submissions, manual rejudging)

### Use Cases

#### Use Case 1: Monitor Contest Health
**Actor**: Organizer  
**Trigger**: Contest goes live  
**Flow**:
1. Organizer opens dashboard
2. Sees real-time stats: total participants, submissions, accepted rate
3. Views activity feed showing recent events (new joins, submissions, rejudges)
4. Observes leaderboard updates as submissions come in
5. Identifies outliers (high penalty times, stuck participants)

#### Use Case 2: Freeze Leaderboard
**Actor**: Organizer  
**Trigger**: 30 minutes before contest end  
**Flow**:
1. Organizer toggles "Freeze Leaderboard" mode
2. Submission Monitoring continues to accept new submissions
3. Leaderboard visual representation "locks" – no rank changes visible
4. After contest end, organizer unfreezes
5. Leaderboard recalculates and updates instantly

#### Use Case 3: Rejudge a Submission
**Actor**: Technical Admin  
**Trigger**: Wrong Answer verdict is incorrect due to system error  
**Flow**:
1. Admin locates submission in Submission Monitoring System
2. Changes verdict from "Wrong Answer" to "Accepted"
3. Participant's problem count increases automatically
4. Leaderboard rank updates (if not frozen)
5. Activity feed logs the rejudge event
6. (Bonus) Can undo the last rejudge

#### Use Case 4: Find Top Performers
**Actor**: Organizer  
**Trigger**: Want to identify early leaders or identify struggling participants  
**Flow**:
1. Use Leaderboard with built-in ranking
2. Use Participant table filters: "Rank < 50" AND "Institution = BITS Pilani"
3. Results show filtered subset
4. Identifies patterns in performance by institution

### Core Features – MoSCoW Prioritization

#### MUST HAVE (70% requirement baseline)
- [x] Contest Overview Dashboard with stats + countdown timer
- [x] Participant Management Table with search + sorting
- [x] Submission Monitoring System with verdict filtering
- [x] Dynamic Leaderboard with real-time ranking
- [x] Leaderboard Freeze Mode (submission tracking during freeze)
- [x] Rejudge System with verdict changes
- [x] Activity Feed (reverse chronological)
- [x] Responsive Design (mobile-first, tablet, desktop)

#### SHOULD HAVE (Next 30%)
- [ ] Multi-level Filtering (combine filters: rank + institution + problems solved)
- [ ] Dark/Light Mode with persistence
- [ ] Export Leaderboard as CSV
- [ ] Basic Analytics (charts showing submission velocity, acceptance rate)

#### NICE TO HAVE (Bonus)
- [ ] Drag-and-drop widget customization
- [ ] Keyboard shortcuts (⌘K search, ⌘L focus leaderboard, etc.)
- [ ] Optimistic UI Updates (instant feedback on rejudge before recalculation)
- [ ] Undo last rejudge action

---

## Architecture Overview

### High-Level System Design

```
┌─────────────────────────────────────────────────────────────────┐
│                     Next.js Frontend App                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────┐    ┌──────────────────┐                   │
│  │  Pages/Routes    │    │  Global Layout   │                   │
│  │  - Dashboard     │    │  - Header Nav    │                   │
│  │  - Submissions   │    │  - Sidebar       │                   │
│  │  - Leaderboard   │    │  - Theme Toggle  │                   │
│  └──────────────────┘    └──────────────────┘                   │
│           ↓                       ↓                               │
│  ┌──────────────────────────────────────────────────┐           │
│  │        Zustand Global State Store                │           │
│  │  - contestStore (contest state + methods)       │           │
│  │  - participantStore (participants + ranking)    │           │
│  │  - submissionStore (submissions + filtering)    │           │
│  │  - activityStore (activity events)              │           │
│  │  - uiStore (freeze mode, theme, filters)        │           │
│  └──────────────────────────────────────────────────┘           │
│           ↓          ↓          ↓          ↓                    │
│  ┌──────────────────────────────────────────────────┐           │
│  │        Business Logic Layer                      │           │
│  │  - rankingEngine.ts (calculate ranks + penalties)│           │
│  │  - filterEngine.ts (multi-level filtering)       │           │
│  │  - rejudgeManager.ts (verdict changes + cascade) │           │
│  │  - activityLogger.ts (log system events)         │           │
│  └──────────────────────────────────────────────────┘           │
│           ↓                                                      │
│  ┌──────────────────────────────────────────────────┐           │
│  │        Mock Data Layer                           │           │
│  │  - mockParticipants.ts                           │           │
│  │  - mockSubmissions.ts                            │           │
│  │  - mockProblems.ts                               │           │
│  │  - mockActivities.ts                             │           │
│  └──────────────────────────────────────────────────┘           │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### Design Principles

1. **Separation of Concerns**: UI ≠ State ≠ Logic ≠ Data
2. **Single Responsibility**: Each store/component does one thing well
3. **Data Immutability**: State changes trigger recalculations, never mutate directly
4. **Reusability**: Components accept data + callbacks, no hardcoded logic
5. **Scalability**: Mock data layer can be swapped for API calls without touching UI

---

## State Management Strategy

### Why Zustand?
- **Lightweight** (vs Redux): Less boilerplate, easier onboarding
- **Flexible**: Works with both Context + hooks
- **Performant**: Minimal re-renders (selector-based subscriptions)
- **TypeScript-friendly**: Strong type inference

### Store Architecture

#### 1. **contestStore** (Contest-level state)
```typescript
interface ContestState {
  // Immutable data
  contestId: string;
  contestName: string;
  contestStatus: 'upcoming' | 'live' | 'ended';
  startTime: Date;
  endTime: Date;
  totalProblems: number;
  
  // Computed values
  countdown: number; // updated every second
  totalParticipants: number;
  totalSubmissions: number;
  acceptedSubmissions: number;
  rejectedSubmissions: number;
  
  // Actions
  updateContestStatus: (status) => void;
  updateCountdown: () => void; // called by useEffect
}
```

**Responsibility**: Contest metadata, timeline, high-level stats

#### 2. **participantStore** (Participant data + ranking)
```typescript
interface ParticipantState {
  participants: Participant[];
  rankedParticipants: Participant[]; // sorted by rank
  filterState: {
    searchTerm: string;
    selectedInstitution: string | null;
    minRank: number | null;
    maxRank: number | null;
    minProblemsSolved: number | null;
  };
  
  // Actions
  addParticipant: (participant) => void;
  updateParticipantScore: (participantId, newProblems) => void;
  applyFilters: (filters) => void;
  recalculateRankings: () => void;
  sortBy: (field: 'rank' | 'name' | 'penalty') => void;
}
```

**Responsibility**: Participant roster, ranking logic, filtering state

#### 3. **submissionStore** (Submission data + filtering)
```typescript
interface SubmissionState {
  submissions: Submission[];
  filterState: {
    verdict: VerdictType | 'ALL';
    participantName: string | null;
    problemId: string | null;
  };
  filteredSubmissions: Submission[];
  
  // Actions
  addSubmission: (submission) => void;
  updateVerdictBySubmissionId: (submissionId, newVerdict) => void;
  applySubmissionFilters: (filters) => void;
  searchSubmissions: (term) => void;
}
```

**Responsibility**: Submission roster, verdict tracking, filtering

#### 4. **uiStore** (UI state)
```typescript
interface UIState {
  isFrozen: boolean;
  theme: 'light' | 'dark';
  activeTab: 'overview' | 'submissions' | 'leaderboard' | 'participants';
  sidebarOpen: boolean;
  
  // Actions
  toggleFreeze: () => void;
  toggleTheme: () => void;
  setActiveTab: (tab) => void;
  setSidebarOpen: (open) => void;
}
```

**Responsibility**: UI toggles, theme, navigation state

#### 5. **activityStore** (Activity log)
```typescript
interface ActivityState {
  activities: Activity[]; // reverse chronological
  
  // Actions
  logActivity: (type, description, timestamp) => void;
  clearActivities: () => void;
}
```

**Responsibility**: Activity event logging

### Store Interactions (Data Flow)

```
User Action (e.g., rejudge submission)
        ↓
Dispatch Action in submissionStore
  - updateVerdictBySubmissionId(submissionId, 'Accepted')
        ↓
Trigger Side-Effect
  - participantStore.recalculateRankings()
  - activityStore.logActivity('Submission rejudged', ...)
        ↓
Update UI Components (subscribed to stores)
  - Leaderboard re-renders with new ranks
  - Activity feed shows rejudge event
  - Participant table shows updated problem count
```

---

## Component Hierarchy

### Folder Structure
```
src/
├── pages/
│   ├── index.tsx                 # Dashboard overview (main landing)
│   ├── submissions.tsx           # Submission monitoring page
│   ├── leaderboard.tsx           # Leaderboard page
│   ├── participants.tsx          # Participant management page
│   └── _app.tsx                  # Next.js app wrapper
│
├── components/
│   ├── layout/
│   │   ├── Header.tsx            # Top navigation
│   │   ├── Sidebar.tsx           # Left sidebar with nav
│   │   ├── ThemeToggle.tsx       # Dark/light mode toggle
│   │   └── Layout.tsx            # Main wrapper
│   │
│   ├── dashboard/
│   │   ├── StatsCard.tsx         # Reusable stat card
│   │   ├── ContestOverview.tsx   # Contest status + stats
│   │   ├── ContestCountdown.tsx  # Countdown timer
│   │   ├── ActivityFeed.tsx      # Activity log component
│   │   └── RecentStats.tsx       # Quick metrics
│   │
│   ├── participants/
│   │   ├── ParticipantTable.tsx  # Main table
│   │   ├── ParticipantRow.tsx    # Table row component
│   │   ├── FilterPanel.tsx       # Multi-level filters
│   │   ├── SearchBar.tsx         # Participant search
│   │   └── Pagination.tsx        # Pagination control
│   │
│   ├── submissions/
│   │   ├── SubmissionTable.tsx   # Main table
│   │   ├── SubmissionRow.tsx     # Table row with verdict badge
│   │   ├── VerdictBadge.tsx      # Verdict status indicator
│   │   ├── SubmissionFilters.tsx # Verdict/problem/participant filters
│   │   └── SubmissionSearch.tsx  # Full-text search
│   │
│   ├── leaderboard/
│   │   ├── LeaderboardTable.tsx  # Main leaderboard
│   │   ├── LeaderboardRow.tsx    # Rank + participant row
│   │   ├── FreezeToggle.tsx      # Freeze mode button
│   │   ├── RankIndicator.tsx     # Rank badge
│   │   └── PenaltyDisplay.tsx    # Penalty time formatter
│   │
│   └── common/
│       ├── Badge.tsx             # Verdict badge, status badge
│       ├── Modal.tsx             # Confirm rejudge modal
│       ├── Spinner.tsx           # Loading indicator
│       ├── ErrorBoundary.tsx     # Error handling wrapper
│       └── ToastNotification.tsx # Action feedback
│
├── stores/
│   ├── contestStore.ts
│   ├── participantStore.ts
│   ├── submissionStore.ts
│   ├── uiStore.ts
│   ├── activityStore.ts
│   └── index.ts                  # Export all stores
│
├── lib/
│   ├── engines/
│   │   ├── rankingEngine.ts      # Ranking + penalty logic
│   │   ├── filterEngine.ts       # Multi-level filtering
│   │   └── rejudgeManager.ts     # Rejudge cascade logic
│   │
│   ├── utils/
│   │   ├── formatters.ts         # Date/time/penalty formatting
│   │   ├── validators.ts         # Input validation
│   │   ├── csvExporter.ts        # CSV export logic
│   │   └── localStorage.ts       # Persistence helpers
│   │
│   └── types/
│       ├── contest.ts
│       ├── participant.ts
│       ├── submission.ts
│       └── activity.ts
│
├── data/
│   ├── mock/
│   │   ├── mockParticipants.ts
│   │   ├── mockSubmissions.ts
│   │   ├── mockProblems.ts
│   │   ├── mockActivities.ts
│   │   └── mockContest.ts
│   │
│   └── seeds/
│       └── generateMockData.ts   # Script to generate realistic data
│
├── styles/
│   ├── globals.css               # Global styles + CSS vars
│   ├── layout.module.css
│   ├── dashboard.module.css
│   ├── table.module.css
│   └── responsive.css            # Mobile-first breakpoints
│
└── hooks/
    ├── useContestTimer.ts        # Countdown timer hook
    ├── useRanking.ts             # Ranking recalculation hook
    ├── useLocalStorage.ts        # Persist state
    ├── useResponsive.ts          # Responsive breakpoints
    └── useDebounce.ts            # Debounced search
```

### Component Design Pattern

All components follow this pattern:

```typescript
// components/dashboard/ContestOverview.tsx
import React, { useMemo } from 'react';
import { useContestStore } from '@/stores';
import styles from './ContestOverview.module.css';

interface ContestOverviewProps {
  // Accept data + callbacks, no store access
}

export const ContestOverview: React.FC<ContestOverviewProps> = ({}) => {
  // Subscribe to store (if needed)
  const { contestStatus, totalParticipants, totalSubmissions } = useContestStore();
  
  // Compute derived data
  const acceptanceRate = useMemo(() => {
    // calculation
  }, [totalSubmissions]);
  
  return (
    <div className={styles.container}>
      {/* JSX */}
    </div>
  );
};
```

**Key Principles**:
- Components are **presentational** by default
- Stores are accessed only at the page level (container pattern)
- Props flow down, state lives in Zustand
- Callbacks flow up (rejudge button → store action → cascade)

---

## Data Flow & Mock Layer

### Mock Data Strategy

**Why Mock Data Matters**:
- Decouples frontend development from backend
- Allows testing state logic without API
- Provides realistic complexity for testing filtering/ranking

### Mock Data Structure

#### mockParticipants.ts
```typescript
export const MOCK_PARTICIPANTS: Participant[] = [
  {
    id: 'p1',
    name: 'Anirudh Kumar',
    institution: 'VIT Chennai',
    problemsSolved: 4,
    penaltyTime: 245, // minutes
    currentRank: 1,
    submissionIds: ['s1', 's3', 's5', 's7'],
  },
  // ... 100+ realistic participants from various institutions
];
```

#### mockSubmissions.ts
```typescript
export const MOCK_SUBMISSIONS: Submission[] = [
  {
    id: 's1',
    participantId: 'p1',
    problemId: 'prob1',
    submissionTime: new Date('2024-01-15T10:05:00'),
    verdict: 'Accepted',
    language: 'Python',
    executionTime: 120, // ms
  },
  // ... realistic verdict distribution (70% accepted, 20% WA, 5% TLE, 5% RE)
];
```

#### mockProblems.ts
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

### Data Generation Strategy

For realistic testing, generate mock data with:
- **Realistic submission distribution**: Early submissions (easy problems), later submissions (hard problems)
- **Verdict distribution**: 70% AC, 20% WA, 5% TLE, 5% RE
- **Institutional variety**: 10+ institutions represented
- **Time-based patterns**: Submissions cluster near contest start and end

---

## Feature Implementation Roadmap

### Phase 1: Foundation (Day 1 - 70% MVA Compliance)

**Goal**: Implement core features to meet 70% requirement

#### Week 1: Setup + Core Infrastructure
- [ ] Next.js project scaffold with TypeScript
- [ ] Zustand store setup (all 5 stores)
- [ ] Mock data layer (participants, submissions, problems)
- [ ] Type definitions (Participant, Submission, Activity, etc.)
- [ ] Layout (Header, Sidebar, Theme Toggle)

#### Week 1: Dashboard Overview
- [ ] Stats cards (total participants, submissions, AC/RE)
- [ ] Contest status indicator
- [ ] Countdown timer (real-time update)
- [ ] Activity feed (reverse chronological)

#### Week 2: Participant Management
- [ ] Participant table with columns: name, institution, rank, problems solved, penalty
- [ ] Search by name (debounced)
- [ ] Basic sorting (by rank, by name, by penalty)
- [ ] Pagination (10 rows/page)

#### Week 2: Submission Monitoring
- [ ] Submission table: participant, problem, time, verdict, language
- [ ] Filter by verdict (dropdown: Pending, Accepted, WA, TLE, RE, etc.)
- [ ] Filter by problem (multi-select)
- [ ] Search by participant name

#### Week 3: Dynamic Leaderboard
- [ ] Leaderboard table: rank, participant, problems solved, penalty time
- [ ] **Ranking engine**: Recalculate on submission verdict change
- [ ] Real-time rank updates (when submissions come in)

#### Week 3: Freeze Mode + Rejudge
- [ ] Toggle "Freeze Leaderboard" button
- [ ] During freeze: submissions appear, but leaderboard doesn't update ranks
- [ ] Rejudge functionality: click verdict cell → change to new verdict → cascade
- [ ] Activity feed logs rejudge events

#### Week 4: Responsive Design + Polish
- [ ] Mobile-first responsive CSS (tablets, desktops)
- [ ] Accessibility audit (ARIA labels, keyboard nav, color contrast)
- [ ] Error boundaries + loading states
- [ ] Dark/Light mode toggle (bonus)

### Phase 2: Enhancements (Days 5-7 - Bonus Features)

- [ ] Multi-level filtering (rank < 50 AND institution = VIT AND problems > 3)
- [ ] CSV export of leaderboard
- [ ] Undo last rejudge action
- [ ] Optimistic UI updates (show rank change immediately)
- [ ] Keyboard shortcuts (⌘K search, ⌘L leaderboard)
- [ ] Analytics dashboard (submission velocity, acceptance rate chart)
- [ ] Local storage persistence (refresh page, state persists)

### Implementation Sequence Rationale

```
foundation
    ↓
dashboard (quickest win, shows contest health)
    ↓
participants (table + search + sort) → reusable table patterns
    ↓
submissions (similar to participants, adds verdict filtering)
    ↓
leaderboard (complex ranking logic, uses participant data)
    ↓
freeze + rejudge (state-driven features, highest complexity)
    ↓
responsive + accessibility (polish, cross-cutting)
```

---

## Technical Decisions & Trade-offs

### 1. Zustand vs Redux vs Context API

| Aspect | Zustand | Redux | Context API |
|--------|---------|-------|------------|
| Bundle Size | ~2kb | ~15kb | <1kb |
| Boilerplate | Low | High | None |
| DevTools | Built-in | Excellent | None |
| Learning Curve | Shallow | Steep | Shallow |
| **For This Project** | ✅ Best fit | Overkill | Not scalable |

**Decision**: Zustand. We have 5 stores with moderate complexity—Zustand strikes the right balance of simplicity and power.

### 2. Next.js vs Create React App

| Aspect | Next.js | CRA |
|--------|---------|-----|
| File-based routing | ✅ | Manual |
| SSR/SSG | Built-in | Requires custom |
| API routes | Built-in | Separate backend |
| Deployment | Vercel (free) | Any static host |
| **For This Project** | ✅ Better | Simpler but no routing |

**Decision**: Next.js. File-based routing organizes pages cleanly; Vercel deployment is effortless for interviews.

### 3. Styling Approach: CSS Modules vs Tailwind vs Styled Components

| Approach | CSS Modules | Tailwind | Styled Components |
|----------|-------------|----------|------------------|
| Performance | Excellent | Excellent | Good (small bundle) |
| Maintainability | Good (scoped) | Excellent (utility-first) | Good (CSS-in-JS) |
| Learning Curve | Shallow | Moderate | Shallow |
| Responsive Design | Manual | Excellent (mobile-first) | Manual |
| **For This Project** | ✅ Chosen | Also great | Overkill |

**Decision**: CSS Modules. Scoped styles prevent naming conflicts; explicit breakpoints show responsive design understanding. (Tailwind would also work—choose based on preference.)

### 4. Ranking Algorithm

**Problem**: Calculate participant rank based on problems solved + penalty time.

**Approach**:
```typescript
// rankingEngine.ts
export const calculateRankings = (participants: Participant[]): Participant[] => {
  return participants
    .map(p => ({
      ...p,
      sortScore: {
        problemsSolved: p.problemsSolved, // primary: more problems = better rank
        penaltyTime: p.penaltyTime,       // secondary: lower penalty = better
      }
    }))
    .sort((a, b) => {
      // Sort by problems solved (descending), then penalty time (ascending)
      if (b.sortScore.problemsSolved !== a.sortScore.problemsSolved) {
        return b.sortScore.problemsSolved - a.sortScore.problemsSolved;
      }
      return a.sortScore.penaltyTime - b.sortScore.penaltyTime;
    })
    .map((p, index) => ({
      ...p,
      currentRank: index + 1,
    }));
};
```

This is called:
1. **When a submission verdict changes** (rejudge)
2. **When a new submission is accepted** (normal contest flow)
3. **When leaderboard is unfrozen** (after freeze mode)

### 5. Freeze Mode Implementation

**Challenge**: Leaderboard visual doesn't update, but submissions keep coming.

**Approach**:
```typescript
// In submissionStore
const addSubmission = (submission) => {
  // Always add to submissions
  submissions.push(submission);
  
  // If NOT frozen, recalculate rankings
  if (!uiStore.getState().isFrozen) {
    participantStore.recalculateRankings();
  }
  
  // Always log activity
  activityStore.logActivity('Submission received', ...);
};
```

**Result**: Submissions appear in Submission Monitoring table immediately; leaderboard stays locked until unfreeze.

### 6. Multi-Level Filtering

**Challenge**: Users want to apply multiple filters simultaneously (rank < 50 AND institution = "VIT" AND problems > 3).

**Approach**:
```typescript
// filterEngine.ts
export const applyMultiLevelFilters = (
  participants: Participant[],
  filters: FilterState
): Participant[] => {
  return participants.filter(p => {
    if (filters.minRank && p.currentRank < filters.minRank) return false;
    if (filters.maxRank && p.currentRank > filters.maxRank) return false;
    if (filters.selectedInstitution && p.institution !== filters.selectedInstitution) return false;
    if (filters.minProblemsSolved && p.problemsSolved < filters.minProblemsSolved) return false;
    if (filters.searchTerm && !p.name.toLowerCase().includes(filters.searchTerm)) return false;
    return true;
  });
};
```

Filters are stored in `participantStore`, applied independently (ANDed together).

---

## Responsive Design Strategy

### Mobile-First Breakpoints

```css
/* Mobile: 320px - 640px */
.container {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* Tablet: 640px - 1024px */
@media (min-width: 640px) {
  .container {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
}

/* Desktop: 1024px+ */
@media (min-width: 1024px) {
  .container {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
  }
}
```

### Component Responsive Patterns

#### Table Responsiveness (mobile-first)
- **Mobile**: Stack into cards, one row = one card
- **Tablet**: 4-5 columns visible, horizontal scroll
- **Desktop**: Full table, all columns visible, no scroll

#### Sidebar Navigation
- **Mobile**: Hamburger menu, off-canvas drawer
- **Tablet**: Collapsible sidebar (toggle icon)
- **Desktop**: Fixed sidebar, always visible

#### Stats Cards
- **Mobile**: 1 column, full width
- **Tablet**: 2 columns
- **Desktop**: 4 columns

---

## Accessibility & Performance

### Accessibility Checklist

#### WCAG 2.1 AA Compliance
- [ ] Color contrast: 4.5:1 for text (WCAG AA)
- [ ] Semantic HTML: Use `<table>`, `<nav>`, `<main>`, `<aside>` appropriately
- [ ] ARIA labels: All buttons, form inputs, tables have `aria-label` or `aria-labelledby`
- [ ] Keyboard navigation: All interactive elements accessible via Tab
- [ ] Focus visible: `:focus` state is visible (outline or highlight)
- [ ] Skip links: "Skip to main content" link at page top
- [ ] Form labels: `<label htmlFor="...">` for all inputs
- [ ] Image alt text: All images have `alt` attributes

#### Screen Reader Testing
- Navigate with VoiceOver (Mac) or NVDA (Windows)
- Tables: Each row is announced with column headers
- Status updates: Use `aria-live="polite"` for leaderboard updates

### Performance Optimization

#### React Rendering
- **Memoization**: Use `useMemo()` for expensive calculations (ranking, filtering)
- **Lazy loading**: Code-split pages using `next/dynamic`
- **Component memoization**: `React.memo()` for table rows (prevents re-render on parent update)

#### Bundle Size
- Zustand: ~2kb (vs Redux ~15kb)
- No unnecessary dependencies
- CSS Modules: Only included styles are bundled

#### Data Loading
- Mock data is loaded synchronously (no waterfall)
- Pagination: Render max 50 rows (DOM efficiency)
- Search/filter: Debounce input (300ms) to prevent spam re-renders

#### Example: Optimized Leaderboard Table
```typescript
const LeaderboardRow = React.memo(({ rank, participant, penalty }) => (
  <tr>
    <td>{rank}</td>
    <td>{participant.name}</td>
    <td>{participant.problemsSolved}</td>
    <td>{formatPenaltyTime(penalty)}</td>
  </tr>
));

const LeaderboardTable = () => {
  const { rankedParticipants } = useParticipantStore();
  const { isFrozen } = useUIStore();
  
  const displayed = useMemo(
    () => rankedParticipants.slice(0, 50), // Show top 50 only
    [rankedParticipants, isFrozen]
  );
  
  return (
    <table>
      <tbody>
        {displayed.map((p) => (
          <LeaderboardRow
            key={p.id}
            rank={p.currentRank}
            participant={p}
            penalty={p.penaltyTime}
          />
        ))}
      </tbody>
    </table>
  );
};
```

---

## Deployment & Testing

### Local Development Workflow

```bash
# Install dependencies
npm install

# Run dev server (hot reload on file change)
npm run dev

# Open http://localhost:3000
```

### Testing Strategy

#### Unit Tests (Ranking Engine, Filter Engine)
```bash
npm run test

# Test files:
# - __tests__/lib/engines/rankingEngine.test.ts
# - __tests__/lib/engines/filterEngine.test.ts
# - __tests__/lib/engines/rejudgeManager.test.ts
```

#### Manual Testing Checklist
- [ ] Add submission → leaderboard updates (if not frozen)
- [ ] Freeze leaderboard → new submissions don't change ranks
- [ ] Unfreeze → ranks recalculate correctly
- [ ] Rejudge AC → WA: participant's problem count decreases, rank updates
- [ ] Filter: rank < 50 AND institution = VIT → works correctly
- [ ] Search participant: debounce works, table filters
- [ ] Mobile (375px): no horizontal scroll, readable text
- [ ] Keyboard: Tab through all interactive elements, Enter/Space works
- [ ] Dark mode: colors have sufficient contrast

### Deployment (Vercel)

```bash
# Push to GitHub
git push origin main

# Vercel auto-deploys on push (free tier)
# Visit: https://your-repo.vercel.app
```

**Why Vercel?**
- Next.js is built by Vercel (native support)
- Free tier, unlimited deployments
- Preview links for PRs
- Environment variables, serverless functions (if needed later)

### README Contents

Your GitHub README should include:

```markdown
# CodeChef Contest Control Center

## Project Overview
A responsive, real-time contest monitoring dashboard for contest organizers.

## Tech Stack
- **Frontend**: React.js, Next.js 14, TypeScript
- **State Management**: Zustand
- **Styling**: CSS Modules
- **Data**: Mock layer (extensible to API)
- **Deployment**: Vercel

## Features Implemented
- [x] Contest Overview Dashboard
- [x] Participant Management (search, sort, paginate)
- [x] Submission Monitoring (filter by verdict/problem)
- [x] Dynamic Leaderboard (real-time ranking)
- [x] Leaderboard Freeze Mode
- [x] Rejudge System (verdict changes + cascade)
- [x] Activity Feed
- [x] Responsive Design (mobile-first)
- [x] Dark/Light Mode (bonus)
- [x] CSV Export (bonus)

## Folder Structure
```
src/
├── pages/          # Next.js pages (routes)
├── components/     # Reusable React components
├── stores/         # Zustand state management
├── lib/            # Business logic, utilities, types
├── data/           # Mock data layer
└── styles/         # CSS Modules
```

## State Management Approach
- **Zustand stores**: contestStore, participantStore, submissionStore, uiStore, activityStore
- **Data flow**: Zustand actions → business logic → component re-render
- **Separation of concerns**: UI components don't know about business logic

## Key Design Decisions
1. **Zustand over Redux**: Simpler API, less boilerplate, scales to this project size
2. **Ranking engine**: Implemented as pure function (testable, reusable)
3. **Freeze mode**: Conditional ranking recalculation (submissions logged, ranks locked)
4. **Multi-level filtering**: AND logic (all filters must pass)

## Getting Started
1. Clone repo: \`git clone ...\`
2. Install: \`npm install\`
3. Dev: \`npm run dev\`
4. Build: \`npm run build && npm run start\`

## Assumptions
- Mock data is sufficient for demo
- Contest is single-day (start + end time)
- Penalty time is cumulative (based on submission timestamps)
- Ranking tiebreaker: Same problems solved → lower penalty wins

## Responsive Breakpoints
- Mobile: 320px - 640px (cards, single column)
- Tablet: 640px - 1024px (2-column grid)
- Desktop: 1024px+ (full layout, multi-column)

## Deployment
- **Live URL**: [https://your-app.vercel.app](link)
- Deployed on Vercel (auto-deploy on git push)

## Contact
Designed and built by [Your Name]
```

---

## Success Criteria

### Before Submission
- [ ] All 70% mandatory features work without bugs
- [ ] Code is clean, readable, follows industry conventions
- [ ] Responsive design tested on mobile (375px), tablet (768px), desktop (1440px)
- [ ] Keyboard navigation works (Tab, Enter, Escape)
- [ ] Leaderboard freeze/unfreeze logic is correct
- [ ] Rejudge cascade correctly updates ranks + activity
- [ ] Multi-level filtering works (AND logic)
- [ ] Deployed on Vercel, live URL works
- [ ] README is comprehensive (setup, architecture, assumptions, screenshots)
- [ ] Git history is clean (meaningful commits)

### Interview-Ready Talking Points

When you walk into the interview:

1. **Architecture**: "I separated concerns into 5 Zustand stores—contest, participant, submission, UI, activity. This makes the app scalable and testable."

2. **Ranking Logic**: "The ranking engine is a pure function that sorts by problems solved first, then penalty time as tiebreaker. It's called when submissions change or freeze mode toggles."

3. **Freeze Mode**: "During freeze mode, submissions are still logged, but ranking recalculation is skipped. When unfrozen, the ranking engine runs once and updates all ranks."

4. **Rejudge Cascade**: "When a verdict changes, I trigger a cascade: update participant's problem count, recalculate their rank, log an activity event, and notify the UI."

5. **Responsive Design**: "I used mobile-first CSS with breakpoints at 640px and 1024px. Tables become cards on mobile, grids on tablet, and full tables on desktop."

6. **Performance**: "I used React.memo for table rows, useMemo for expensive calculations, and debounced search input to minimize re-renders."

---

## Conclusion

This architecture is **interview-winning** because it demonstrates:

✅ **Engineering thinking**: Clear separation of concerns, scalable patterns  
✅ **State management expertise**: Zustand choice, store architecture, data flow  
✅ **Complex logic**: Ranking algorithm, freeze mode, rejudge cascades  
✅ **Real-world skills**: Responsive design, accessibility, performance optimization  
✅ **Professional practices**: Clean code, meaningful commits, comprehensive documentation  

Good luck! 🚀
