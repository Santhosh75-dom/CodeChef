import { Participant, Submission, Problem, Verdict, Activity, ActivityType } from '../lib/types';

// Contest duration is 3 hours (180 minutes)
export const CONTEST_START = new Date(Date.now() - 60 * 60 * 1000).toISOString(); // Started 1 hour ago
export const CONTEST_END = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(); // Ends in 2 hours

export const MOCK_PROBLEMS: Problem[] = [
  { id: 'prob1', title: 'Fibonacci Queries', difficulty: 'Easy', tags: ['Math', 'DP'] },
  { id: 'prob2', title: 'Chef and Array Sort', difficulty: 'Easy', tags: ['Sorting', 'Arrays'] },
  { id: 'prob3', title: 'Minimum Spanning Chef', difficulty: 'Medium', tags: ['Graphs', 'Greedy'] },
  { id: 'prob4', title: 'Dynamic Segment Tree', difficulty: 'Medium', tags: ['Data Structures'] },
  { id: 'prob5', title: 'Substring Matching', difficulty: 'Medium', tags: ['Strings', 'Hashing'] },
  { id: 'prob6', title: 'Max Flow Optimization', difficulty: 'Hard', tags: ['Network Flow', 'Graphs'] },
  { id: 'prob7', title: 'Bitwise XOR Matrix', difficulty: 'Hard', tags: ['Bitmask', 'Matrices'] },
  { id: 'prob8', title: 'Chef and N-Queens 3D', difficulty: 'Hard', tags: ['Backtracking', 'Recursion'] },
];

const NAMES = [
  'Aarav Patel', 'Aditya Sharma', 'Akash Verma', 'Ananya Iyer', 'Aniket Das', 'Arjun Rao', 'Bhavana Reddy',
  'Chaitanya Kumar', 'Deepak Mishra', 'Divya Nair', 'Ganesh Hegde', 'Harish Joshi', 'Isha Gupta', 'Jai Prakash',
  'Kartik Sen', 'Kavya Pillai', 'Manoj Gowda', 'Meera Nair', 'Nikhil Saxena', 'Nisha Roy', 'Pranav Murthy',
  'Priya Chauhan', 'Rahul Deshmukh', 'Rohan Mehta', 'Sanjana Sen', 'Siddharth Bose', 'Sneha Kulkarni', 'Tanvi Bhat',
  'Varun Nair', 'Vikram Singh', 'Yash Wardhan', 'Abhinav Jha', 'Aishwarya Sen', 'Alok Pandey', 'Amit Singhal',
  'Anjali Tiwari', 'Apoorva Garg', 'Ashish Kapoor', 'Ayush Goel', 'Devendra Yadav', 'Gaurav Agrawal', 'Himanshu Shah',
  'Jyoti Ranjan', 'Kunal Bansal', 'Lokesh Dutt', 'Manish Poddar', 'Mohit Saini', 'Neha Mittal', 'Pankaj Kumar',
  'Prateek Jain', 'Rajesh Khandelwal', 'Ritu Karana', 'Sandeep Soni', 'Shalini Varma', 'Shruti Rastogi', 'Sumit Sahu',
  'Tarun Bhatia', 'Umesh Dwivedi', 'Vijay Salvi', 'Vivek Singhal'
];

const INSTITUTIONS = [
  'VIT Vellore', 'IIT Madras', 'NIT Trichy', 'BITS Pilani', 'IIT Bombay', 'DTU Delhi', 'IIIT Hyderabad',
  'VIT Chennai', 'RV College of Engineering', 'PES University', 'NIT Surathkal', 'IIT Delhi', 'NSUT Delhi'
];

const LANGUAGES = ['C++', 'Java', 'Python 3', 'Go', 'Rust'];

// Programmatically generate 120 participants
export const MOCK_PARTICIPANTS: Participant[] = [];
for (let i = 1; i <= 120; i++) {
  const name = NAMES[i % NAMES.length] + ' ' + (String.fromCharCode(65 + (i % 26))) + '.';
  const institution = INSTITUTIONS[i % INSTITUTIONS.length];
  MOCK_PARTICIPANTS.push({
    id: `p_${i}`,
    name,
    institution,
    problemsSolved: 0,
    penaltyTime: 0,
    currentRank: 0,
    submissionIds: [],
  });
}

// Programmatically generate ~500 submissions
export const MOCK_SUBMISSIONS: Submission[] = [];
let subIdCounter = 1;

// Helper to get random item
const randomItem = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const randomRange = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

// Seed reproducible random submissions
for (let i = 0; i < 520; i++) {
  const pIdx = i % MOCK_PARTICIPANTS.length;
  const participant = MOCK_PARTICIPANTS[pIdx];
  const problem = MOCK_PROBLEMS[i % MOCK_PROBLEMS.length];
  
  // Submission time distributed within the first hour of contest
  const timeOffsetSec = randomRange(60, 3600); // 1 min to 60 mins
  const submissionTime = new Date(new Date(CONTEST_START).getTime() + timeOffsetSec * 1000).toISOString();
  
  // Verdict weights: 40% Accepted, 35% Wrong Answer, 15% TLE, 10% RuntimeError
  const randVal = Math.random();
  let verdict = Verdict.Accepted;
  if (randVal > 0.4 && randVal <= 0.75) verdict = Verdict.WrongAnswer;
  else if (randVal > 0.75 && randVal <= 0.9) verdict = Verdict.TimeLimitExceeded;
  else if (randVal > 0.9) verdict = Verdict.RuntimeError;

  const id = `sub_${subIdCounter++}`;
  const submission: Submission = {
    id,
    participantId: participant.id,
    participantName: participant.name,
    problemId: problem.id,
    submissionTime,
    verdict,
    language: randomItem(LANGUAGES),
    executionTime: verdict === Verdict.Accepted ? randomRange(10, 450) : undefined,
  };

  MOCK_SUBMISSIONS.push(submission);
  participant.submissionIds.push(id);
}

// Compute the scores and penalties based on initial submissions
// Standard CodeChef/ACM-ICPC rules:
// - A problem is solved if there's at least one Accepted submission.
// - Penalty = Time of first Accepted submission (minutes from start) + 20 minutes for each rejected submission on that problem before the first Accepted submission.
MOCK_PARTICIPANTS.forEach((participant) => {
  const pSubmissions = MOCK_SUBMISSIONS.filter(s => s.participantId === participant.id);
  
  let solvedCount = 0;
  let penalty = 0;

  MOCK_PROBLEMS.forEach((problem) => {
    const probSubs = pSubmissions
      .filter(s => s.problemId === problem.id)
      .sort((a, b) => new Date(a.submissionTime).getTime() - new Date(b.submissionTime).getTime());
    
    if (probSubs.length === 0) return;

    const firstAcIdx = probSubs.findIndex(s => s.verdict === Verdict.Accepted);
    if (firstAcIdx !== -1) {
      solvedCount++;
      // Time of Accepted submission in minutes from start
      const startMs = new Date(CONTEST_START).getTime();
      const acMs = new Date(probSubs[firstAcIdx].submissionTime).getTime();
      const minsFromStart = Math.floor((acMs - startMs) / 60000);
      
      // Penalty is minutes from start + 20 mins for each pre-AC submission
      penalty += minsFromStart + firstAcIdx * 20;
    }
  });

  participant.problemsSolved = solvedCount;
  participant.penaltyTime = penalty;
});

// Sort participants by standard rules to compute ranks
export const calculateLiveRanks = (parts: Participant[]): Participant[] => {
  return [...parts]
    .sort((a, b) => {
      if (b.problemsSolved !== a.problemsSolved) {
        return b.problemsSolved - a.problemsSolved;
      }
      return a.penaltyTime - b.penaltyTime;
    })
    .map((p, idx) => ({ ...p, currentRank: idx + 1 }));
};

const initialRanked = calculateLiveRanks(MOCK_PARTICIPANTS);
MOCK_PARTICIPANTS.forEach(p => {
  const ranked = initialRanked.find(r => r.id === p.id);
  if (ranked) {
    p.currentRank = ranked.currentRank;
  }
});

// Seed some initial activities
export const MOCK_ACTIVITIES: Activity[] = [
  {
    id: 'act_1',
    type: ActivityType.LeaderboardFrozen,
    description: 'Contest Control Center initialized successfully.',
    timestamp: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
  },
  {
    id: 'act_2',
    type: ActivityType.ParticipantJoined,
    description: '120 participants verified and checked in.',
    timestamp: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
  },
];
