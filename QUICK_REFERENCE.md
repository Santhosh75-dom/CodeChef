# CodeChef Control Center – Quick Reference Cheat Sheet

**TL;DR for Busy Hackers**

---

## Architecture at a Glance

```
UI Components (Presentational)
       ↓
Zustand Stores (State Management)
       ↓
Business Logic Engines (Pure Functions)
       ↓
Mock Data Layer (Decoupled)
```

**5 Stores**:
1. `contestStore` – contest metadata + metrics
2. `participantStore` – participants + ranking + filtering
3. `submissionStore` – submissions + verdicts + filtering
4. `uiStore` – freeze mode, theme, active tab
5. `activityStore` – activity log (reverse chronological)

---

## Quick Setup

```bash
npx create-next-app@latest --typescript
npm install zustand

# Create folder structure
mkdir -p src/{pages,components,stores,lib,data,styles,hooks}
mkdir -p src/components/{layout,dashboard,participants,submissions,leaderboard,common}
mkdir -p src/lib/{engines,utils,types}
mkdir -p src/data/mock
```

---

## Store Template

```typescript
import { create } from 'zustand';

interface StoreState {
  // Data
  data: Type[];
  
  // Actions
  addItem: (item) => void;
  removeItem: (id) => void;
}

export const useMyStore = create<StoreState>((set, get) => ({
  data: [],
  
  addItem: (item) => set((state) => ({
    data: [...state.data, item],
  })),
  
  removeItem: (id) => set((state) => ({
    data: state.data.filter((item) => item.id !== id),
  })),
}));
```

---

## Key Engines

### Ranking Engine
```typescript
export const calculateRankings = (participants) => {
  return [...participants]
    .sort((a, b) => {
      if (b.problemsSolved !== a.problemsSolved) {
        return b.problemsSolved - a.problemsSolved;
      }
      return a.penaltyTime - b.penaltyTime;
    })
    .map((p, idx) => ({ ...p, currentRank: idx + 1 }));
};
```

**Call when**: Submission verdict changes, freeze toggles

### Filter Engine
```typescript
export const applyFilters = (items, filters) => {
  return items.filter((item) => {
    if (filters.searchTerm && !item.name.includes(filters.searchTerm)) return false;
    if (filters.minRank && item.rank < filters.minRank) return false;
    // ... more filters with AND logic
    return true;
  });
};
```

### Rejudge Cascade
```typescript
const handleRejudge = (submissionId, newVerdict) => {
  // 1. Update submission
  submissionStore.updateVerdictBySubmissionId(submissionId, newVerdict);
  
  // 2. Update participant score
  participantStore.updateParticipantScore(participantId, deltaProblems);
  
  // 3. Recalculate rankings (if not frozen)
  if (!isFrozen) participantStore.recalculateRankings();
  
  // 4. Log activity
  activityStore.logActivity(ActivityType.SubmissionRejudged, ...);
};
```

---

## Component Patterns

### Container (Page) - Accesses Store
```typescript
export default function Dashboard() {
  const { data } = useMyStore();
  const { isFrozen } = useUIStore();
  
  return <PresentationalComponent data={data} />;
}
```

### Presentational Component - No Store Access
```typescript
interface ComponentProps {
  data: Type[];
  onAction: (id: string) => void;
}

export const Component: React.FC<ComponentProps> = ({ data, onAction }) => {
  return (
    <div>
      {data.map((item) => (
        <ItemRow key={item.id} item={item} onClick={() => onAction(item.id)} />
      ))}
    </div>
  );
};
```

---

## Responsive CSS Pattern (Mobile-First)

```css
/* Default: Mobile (320px) */
.container {
  display: flex;
  flex-direction: column;
}

/* Tablet (640px+) */
@media (min-width: 640px) {
  .container {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
}

/* Desktop (1024px+) */
@media (min-width: 1024px) {
  .container {
    grid-template-columns: 1fr 1fr 1fr 1fr;
  }
}
```

---

## Table Responsive Pattern

**Mobile**: Card layout
```typescript
<div className={styles.card}>
  <div>{label}: {value}</div>
  {/* repeat for each column */}
</div>
```

**Desktop**: Table
```typescript
<table>
  <tr>
    <th>Col 1</th>
    <th>Col 2</th>
  </tr>
</table>
```

---

## Hooks You'll Need

### useDebounce
```typescript
export const useDebounce = <T,>(value: T, delay: number): T => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debounced;
};
```

### useContestTimer
```typescript
export const useContestTimer = () => {
  const { updateCountdown } = useContestStore();
  useEffect(() => {
    const interval = setInterval(() => updateCountdown(), 1000);
    return () => clearInterval(interval);
  }, [updateCountdown]);
};
```

### useMemo for Expensive Calculations
```typescript
const rankedList = useMemo(
  () => calculateRankings(participants),
  [participants] // only recalculate if participants change
);
```

---

## Common UI Patterns

### Stats Card
```typescript
<div className={styles.card}>
  <div className={styles.label}>Total Participants</div>
  <div className={styles.value}>150</div>
</div>
```

### Badge (for verdict)
```typescript
<span style={{ backgroundColor: VERDICT_COLORS[verdict] }}>
  {verdict}
</span>
```

### Modal
```typescript
{showModal && (
  <div className={styles.overlay} onClick={onClose}>
    <div className={styles.modal} onClick={e => e.stopPropagation()}>
      {/* modal content */}
    </div>
  </div>
)}
```

### Pagination
```typescript
<button disabled={page === 1} onClick={() => setPage(page - 1)}>
  Previous
</button>
<span>Page {page} of {totalPages}</span>
<button disabled={page === totalPages} onClick={() => setPage(page + 1)}>
  Next
</button>
```

---

## Testing Checklist

- [ ] Add submission → leaderboard updates (if not frozen)
- [ ] Freeze leaderboard → no rank updates
- [ ] Unfreeze → ranks recalculate
- [ ] Rejudge AC → WA: problem count decreases, rank updates
- [ ] Multi-filter: rank < 50 AND institution = VIT → correct results
- [ ] Search: debounce works, table filters on input
- [ ] Mobile (375px): no horizontal scroll, sidebar works
- [ ] Tablet (768px): grid layout correct
- [ ] Desktop (1440px): full layout visible
- [ ] Dark mode: contrast sufficient
- [ ] Keyboard: Tab through all elements
- [ ] CSV export: downloads with correct data

---

## Performance Tips

1. **Memoize table rows**:
   ```typescript
   const TableRow = React.memo(({ item, onClick }) => (...));
   ```

2. **Debounce search**:
   ```typescript
   const debouncedSearch = useDebounce(searchTerm, 300);
   ```

3. **Paginate tables**:
   ```typescript
   const displayed = filteredItems.slice(0, 50); // Show max 50 rows
   ```

4. **useMemo for calculations**:
   ```typescript
   const acceptanceRate = useMemo(
     () => (accepted / total * 100).toFixed(1),
     [accepted, total]
   );
   ```

---

## Types You'll Need

```typescript
// Verdict types
enum Verdict {
  Pending = 'Pending',
  Running = 'Running',
  Accepted = 'Accepted',
  WrongAnswer = 'Wrong Answer',
  TimeLimitExceeded = 'Time Limit Exceeded',
  RuntimeError = 'Runtime Error',
}

// Participant
interface Participant {
  id: string;
  name: string;
  institution: string;
  problemsSolved: number;
  penaltyTime: number;
  currentRank: number;
  submissionIds: string[];
}

// Submission
interface Submission {
  id: string;
  participantId: string;
  problemId: string;
  submissionTime: Date;
  verdict: Verdict;
  language: string;
}

// Activity
enum ActivityType {
  ParticipantJoined = 'participant_joined',
  SubmissionReceived = 'submission_received',
  SubmissionRejudged = 'submission_rejudged',
  LeaderboardFrozen = 'leaderboard_frozen',
  LeaderboardUnfrozen = 'leaderboard_unfrozen',
}

interface Activity {
  id: string;
  type: ActivityType;
  description: string;
  timestamp: Date;
}
```

---

## Deployment Checklist

```bash
# 1. Build locally
npm run build

# 2. Test production build
npm run start

# 3. Push to GitHub
git add .
git commit -m "final: polished version ready for deployment"
git push origin main

# 4. Vercel deploys automatically
# Visit: https://your-repo.vercel.app

# 5. Share link in submission form
```

---

## Common Mistakes to Avoid

❌ **Mutating state directly**
```typescript
state.participants[0].name = "New"; // BAD
```

✅ **Immutable updates**
```typescript
set(state => ({
  participants: state.participants.map(p =>
    p.id === id ? { ...p, name: "New" } : p
  )
}));
```

---

❌ **Props drilling**
```typescript
<Child data={data} />
<GrandChild data={data} /> // Should use store instead
```

✅ **Store-based state**
```typescript
const { data } = useMyStore(); // Both components access directly
```

---

❌ **Forgetting dependency arrays**
```typescript
useEffect(() => {
  // This runs on EVERY render!
  updateCountdown();
}); // Missing dependency array
```

✅ **Proper dependencies**
```typescript
useEffect(() => {
  updateCountdown();
}, [updateCountdown]); // Runs only when updateCountdown changes
```

---

❌ **Hardcoded values**
```typescript
const acceptanceRate = (380 / 542 * 100).toFixed(1);
```

✅ **Dynamic calculations**
```typescript
const acceptanceRate = (acceptedSubmissions / totalSubmissions * 100).toFixed(1);
```

---

## File Organization

```
src/
├── pages/           # Next.js routes (auto-routed)
├── components/      # Reusable UI components
├── stores/          # Zustand stores (state)
├── lib/
│   ├── engines/     # ranking, filter, rejudge logic
│   ├── utils/       # formatters, validators, helpers
│   └── types/       # TypeScript interfaces
├── data/
│   └── mock/        # Mock data for development
├── styles/          # CSS Modules
├── hooks/           # Custom React hooks
└── README.md
```

---

## Quick Commands

```bash
# Dev mode (watch + hot reload)
npm run dev

# Build for production
npm run build

# Run production build locally
npm run start

# Linting
npm run lint

# Format code (add prettier if needed)
npm run format

# Type checking
npx tsc --noEmit
```

---

## Useful Links (for interview)

- **React Docs**: https://react.dev
- **Next.js Docs**: https://nextjs.org/docs
- **Zustand Docs**: https://github.com/pmndrs/zustand
- **TypeScript Handbook**: https://www.typescriptlang.org/docs
- **Vercel Deployment**: https://vercel.com/docs

---

## Interview Script (60 seconds)

> "I built a **Contest Control Center** using **Next.js and Zustand**. The app has five stores managing contest, participants, submissions, UI state, and activities.
>
> The key challenge was **real-time ranking updates** with a **freeze mode**. I implemented a pure function ranking engine that sorts by problems solved first, then penalty time. When submissions come in, if freeze mode is active, the ranking display locks—but submissions still log.
>
> When you **rejudge a submission**, it triggers a cascade: the verdict updates, participant score changes, rankings recalculate (unless frozen), and an activity logs it. All changes flow instantly to the UI.
>
> I made it **responsive** with mobile-first CSS, **accessible** with ARIA labels and keyboard navigation, and deployed on **Vercel**. The architecture is scalable—mock data can swap for a real API without touching the UI."

---

## If Things Go Wrong

**Leaderboard not updating**: Check if ranking engine is called after submission verdict change
**Filters not working**: Verify filters are ANDed together (all conditions must pass)
**Mobile layout broken**: Check breakpoint, make sure media query is correct
**Zustand not updating**: Ensure you're using `set()` not direct mutation
**Component not re-rendering**: Add component to store subscription or use `useShallow()`

---

## Final Checklist Before Submission

- [ ] All 70% features working
- [ ] Code is clean and readable
- [ ] Responsive tested (mobile, tablet, desktop)
- [ ] Keyboard navigation works
- [ ] Git history is clean (20+ commits)
- [ ] README is comprehensive
- [ ] Deployed on Vercel with live link
- [ ] No console errors
- [ ] Dark mode works
- [ ] CSV export works
- [ ] Freeze/unfreeze logic correct
- [ ] Rejudge cascade works
- [ ] Can explain every decision

---

**You've got this! Build fast, ship confidently.** 🚀
