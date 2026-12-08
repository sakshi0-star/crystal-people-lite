import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  CheckCircle2,
  Clock,
  Sparkles,
  LogOut,
  Send,
  AlertTriangle,
  TrendingUp,
  MessageSquare,
  Search,
  ChevronRight,
  RotateCcw,
  Award,
  Calendar,
  UserCheck,
  Bot,
  Loader2,
  ShieldCheck,
  Star
} from 'lucide-react';
import { callGemini, AI_MODE } from './lib/ai';

// ============================================================================
// CONSTANTS & SEED DATA
// ============================================================================
const CURRENT_MONTH = '2026-12';
const CURRENT_MONTH_LABEL = 'December 2026';
const STORAGE_KEY = 'crystal_people_lite_reviews_v1';

const MANAGER_USER = {
  id: 'mgr-1',
  name: 'Sarah Jenkins',
  role: 'manager',
  title: 'Head of Operations',
  avatar: 'SJ'
};

const SEED_EMPLOYEES = [
  { id: 'emp-01', name: 'Alex Rivera', department: 'Engineering', title: 'Frontend Engineer', avatar: 'AR' },
  { id: 'emp-02', name: 'Priya Nair', department: 'Product', title: 'Product Manager', avatar: 'PN' },
  { id: 'emp-03', name: 'Marcus Chen', department: 'Engineering', title: 'Backend Engineer', avatar: 'MC' },
  { id: 'emp-04', name: 'Elena Rostova', department: 'Design', title: 'Senior UX Designer', avatar: 'ER' },
  { id: 'emp-05', name: 'David Kim', department: 'Engineering', title: 'DevOps Engineer', avatar: 'DK' },
  { id: 'emp-06', name: 'Sofia Alvarez', department: 'Customer Success', title: 'CS Lead', avatar: 'SA' },
  { id: 'emp-07', name: 'Liam O’Connor', department: 'Sales', title: 'Account Executive', avatar: 'LO' },
  { id: 'emp-08', name: 'Aisha Patel', department: 'Engineering', title: 'QA Engineer', avatar: 'AP' },
  { id: 'emp-09', name: 'Noah Brooks', department: 'Marketing', title: 'Growth Specialist', avatar: 'NB' },
  { id: 'emp-10', name: 'Maya Lin', department: 'Design', title: 'Visual Designer', avatar: 'ML' },
  { id: 'emp-11', name: 'Ethan Wright', department: 'Sales', title: 'SDR', avatar: 'EW' },
  { id: 'emp-12', name: 'Zara Hassan', department: 'Product', title: 'Product Analyst', avatar: 'ZH' },
  { id: 'emp-13', name: 'Lucas Meyer', department: 'Engineering', title: 'Fullstack Engineer', avatar: 'LM' },
  { id: 'emp-14', name: 'Chloe Dubois', department: 'Marketing', title: 'Content Strategist', avatar: 'CD' },
  { id: 'emp-15', name: 'Ryan Kulkarni', department: 'Customer Success', title: 'Support Specialist', avatar: 'RK' },
  { id: 'emp-16', name: 'Hannah Abbott', department: 'Operations', title: 'People Ops Coordinator', avatar: 'HA' },
  { id: 'emp-17', name: 'Omar Farooq', department: 'Engineering', title: 'Mobile Engineer', avatar: 'OF' },
  { id: 'emp-18', name: 'Grace Park', department: 'Finance', title: 'Financial Analyst', avatar: 'GP' },
  { id: 'emp-19', name: 'Leo Silva', department: 'Sales', title: 'Account Manager', avatar: 'LS' },
  { id: 'emp-20', name: 'Nadia Kowalski', department: 'Operations', title: 'Office & Ops Lead', avatar: 'NK' }
];

// Generate realistic 3-month historical reviews + partial December reviews
function createInitialReviews() {
  const reviews = [];
  const months = [
    { key: '2026-09', label: 'September 2026' },
    { key: '2026-10', label: 'October 2026' },
    { key: '2026-11', label: 'November 2026' }
  ];

  const sampleComments = [
    'Delivered sprint goals ahead of schedule and mentored junior teammates during code reviews.',
    'Consistent attendance and reliable execution. Could speak up more in cross-functional syncs.',
    'Strong collaboration across product and design. Output quality remained very high all month.',
    'Missed two morning standups due to scheduling conflicts, though deliverables were solid.',
    'Exceptional ownership on the Q4 launch. Helped unblock three teammates under tight deadlines.',
    'Work quality is improving steadily; let’s focus on documenting edge cases more thoroughly.',
    'Great energy in team workshops and very responsive to customer escalations.'
  ];

  SEED_EMPLOYEES.forEach((emp, idx) => {
    months.forEach((m, mIdx) => {
      // Create varied but realistic trajectories
      const base = idx % 5 === 0 ? 3 : idx % 3 === 0 ? 4 : 4;
      const trend = mIdx === 2 && idx % 4 === 0 ? 1 : 0;
      const dip = mIdx === 1 && idx % 6 === 0 ? -1 : 0;

      const outputQuality = Math.min(5, Math.max(2, base + trend + dip));
      const attendance = Math.min(5, Math.max(2, (idx % 7 === 0 ? 3 : 5) + (mIdx === 2 ? 0 : 0)));
      const teamwork = Math.min(5, Math.max(2, base + (idx % 2 === 0 ? 1 : 0) + dip));

      reviews.push({
        id: `rev-${emp.id}-${m.key}`,
        employeeId: emp.id,
        month: m.key,
        monthLabel: m.label,
        outputQuality,
        attendance,
        teamwork,
        comment: sampleComments[(idx + mIdx) % sampleComments.length],
        createdAt: `${m.key}-28T16:30:00.000Z`,
        reviewer: MANAGER_USER.name
      });
    });

    // Mark first 8 employees as already reviewed for December 2026
    if (idx < 8) {
      reviews.push({
        id: `rev-${emp.id}-${CURRENT_MONTH}`,
        employeeId: emp.id,
        month: CURRENT_MONTH,
        monthLabel: CURRENT_MONTH_LABEL,
        outputQuality: idx === 4 ? 2 : 4 + (idx % 2),
        attendance: idx === 4 ? 3 : 5,
        teamwork: idx === 4 ? 2 : 4,
        comment:
          idx === 4
            ? 'Struggled with deployment deadlines this month and missed two syncs. Let’s pair up next sprint to get back on track.'
            : 'Strong finish to the year—consistent delivery, great team spirit, and proactive communication.',
        createdAt: `${CURRENT_MONTH}-05T14:15:00.000Z`,
        reviewer: MANAGER_USER.name
      });
    }
  });

  return reviews;
}

// ============================================================================
// UI HELPERS
// ============================================================================
function getAverageScore(review) {
  return ((review.outputQuality + review.attendance + review.teamwork) / 3).toFixed(1);
}

function ScoreBadge({ score }) {
  const num = Number(score);
  const color =
    num >= 4.5
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : num >= 3.5
      ? 'bg-sky-50 text-sky-700 border-sky-200'
      : num >= 2.5
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-rose-50 text-rose-700 border-rose-200';

  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${color}`}>
      <Star className="w-3 h-3 fill-current" />
      {score}
    </span>
  );
}

// ============================================================================
// MAIN APP COMPONENT
// ============================================================================
export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [reviews, setReviews] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : createInitialReviews();
    } catch {
      return createInitialReviews();
    }
  });

  // Persist reviews to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
    } catch {
      // Ignore storage quota errors
    }
  }, [reviews]);

  const handleResetDemo = () => {
    const fresh = createInitialReviews();
    setReviews(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore
    }
  };

  if (!currentUser) {
    return <LoginScreen onLogin={setCurrentUser} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-sm">
              CP
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
                Crystal People <span className="text-indigo-600 font-medium">Lite</span>
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                Monthly Performance Check-ins • {CURRENT_MONTH_LABEL} • AI: {AI_MODE === 'gemini' ? 'Gemini' : 'Demo mode'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleResetDemo}
              title="Reset demo data to initial state"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>

            <div className="h-6 w-px bg-slate-200" />

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
                {currentUser.avatar}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold text-slate-900 leading-none">{currentUser.name}</p>
                <p className="text-[11px] text-slate-500 capitalize mt-0.5">{currentUser.role}</p>
              </div>
            </div>

            <button
              onClick={() => setCurrentUser(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Switch</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {currentUser.role === 'manager' ? (
          <ManagerDashboard
            reviews={reviews}
            onAddReview={(newReview) => setReviews((prev) => [newReview, ...prev.filter((r) => !(r.employeeId === newReview.employeeId && r.month === newReview.month))])}
          />
        ) : (
          <EmployeeDashboard employee={currentUser} reviews={reviews} />
        )}
      </main>
    </div>
  );
}

// ============================================================================
// LOGIN SCREEN
// ============================================================================
function LoginScreen({ onLogin }) {
  const [selectedEmpId, setSelectedEmpId] = useState(SEED_EMPLOYEES[0].id);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200/80 p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">
            CP
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Crystal People (Lite)</h1>
            <p className="text-xs text-slate-500">Crystal Group • Internal Check-in Portal</p>
          </div>
        </div>

        <p className="text-sm text-slate-600 mb-6">
          Select a role below to explore the monthly performance check-in prototype.
        </p>

        {/* Manager Login Card */}
        <div className="mb-5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Manager Access
          </label>
          <button
            onClick={() => onLogin(MANAGER_USER)}
            className="w-full flex items-center justify-between p-4 rounded-xl border-2 border-indigo-100 bg-indigo-50/50 hover:bg-indigo-50 hover:border-indigo-300 transition text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
                SJ
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Sarah Jenkins</p>
                <p className="text-xs text-slate-500">Head of Operations • 20 Direct Reports</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-indigo-400 group-hover:translate-x-0.5 transition" />
          </button>
        </div>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-2 text-slate-400 font-medium">Or sign in as employee</span>
          </div>
        </div>

        {/* Employee Selector */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Select Employee (20 Team Members)
          </label>
          <select
            value={selectedEmpId}
            onChange={(e) => setSelectedEmpId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {SEED_EMPLOYEES.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} — {emp.title} ({emp.department})
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              const emp = SEED_EMPLOYEES.find((e) => e.id === selectedEmpId);
              if (emp) onLogin({ ...emp, role: 'employee' });
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition flex items-center justify-center gap-2"
          >
            <UserCheck className="w-4 h-4" />
            View Employee Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MANAGER DASHBOARD
// ============================================================================
function ManagerDashboard({ reviews, onAddReview }) {
  const [filterStatus, setFilterStatus] = useState('all'); // all | pending | reviewed
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(SEED_EMPLOYEES[8].id); // Default to first pending

  // Review Form State
  const [outputQuality, setOutputQuality] = useState(4);
  const [attendance, setAttendance] = useState(5);
  const [teamwork, setTeamwork] = useState(4);
  const [comment, setComment] = useState('');
  const [submitMessage, setSubmitMessage] = useState(null);

  // AI Feature 1: Consistency Check State
  const [consistencyLoading, setConsistencyLoading] = useState(false);
  const [consistencyResult, setConsistencyResult] = useState(null);

  // AI Feature 2: HR Assistant State
  const [hrQuery, setHrQuery] = useState('');
  const [hrLoading, setHrLoading] = useState(false);
  const [hrAnswer, setHrAnswer] = useState(null);

  // Compute current month review status for all 20 employees
  const teamStatus = useMemo(() => {
    return SEED_EMPLOYEES.map((emp) => {
      const currentReview = reviews.find(
        (r) => r.employeeId === emp.id && r.month === CURRENT_MONTH
      );
      return {
        ...emp,
        reviewedThisMonth: Boolean(currentReview),
        currentReview
      };
    });
  }, [reviews]);

  const reviewedCount = teamStatus.filter((e) => e.reviewedThisMonth).length;
  const pendingCount = teamStatus.length - reviewedCount;

  const filteredTeam = useMemo(() => {
    return teamStatus.filter((emp) => {
      const matchesFilter =
        filterStatus === 'all' ||
        (filterStatus === 'pending' && !emp.reviewedThisMonth) ||
        (filterStatus === 'reviewed' && emp.reviewedThisMonth);
      const matchesSearch =
        emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.department.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [teamStatus, filterStatus, searchQuery]);

  // AI Feature 1: Score vs Comment Consistency Check
  const handleCheckConsistency = async () => {
    if (!comment.trim()) {
      setConsistencyResult({
        isConsistent: false,
        flagReason: 'Please write a short comment before running the consistency check.',
        suggestion: 'Add 1–2 sentences explaining the scores above.'
      });
      return;
    }

    setConsistencyLoading(true);
    setConsistencyResult(null);

    try {
      const emp = SEED_EMPLOYEES.find((e) => e.id === selectedEmployeeId);
      const prompt = `Analyze this performance review for ${emp?.name || 'an employee'}:
- Output Quality: ${outputQuality}/5
- Attendance: ${attendance}/5
- Teamwork: ${teamwork}/5
- Written Comment: "${comment}"

Check if the 1-5 numerical scores are consistent with the tone and substance of the written comment. For example, flag if scores are 4-5/5 while the comment is critical, or if scores are 1-2/5 while the comment is overly positive or vague.`;

      const schema = {
        type: 'OBJECT',
        properties: {
          isConsistent: { type: 'BOOLEAN' },
          flagReason: { type: 'STRING' },
          suggestion: { type: 'STRING' }
        },
        required: ['isConsistent', 'flagReason', 'suggestion']
      };

      const data = await callGemini({
        prompt,
        systemInstruction:
          'You are an HR calibration assistant. Be concise, fair, and practical.',
        responseSchema: schema
      });

      setConsistencyResult(data);
    } catch {
      setConsistencyResult({
        isConsistent: true,
        flagReason: 'AI check unavailable right now, but you can still submit your review.',
        suggestion: ''
      });
    } finally {
      setConsistencyLoading(false);
    }
  };

  const handleSubmitReview = (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      setSubmitMessage({ type: 'error', text: 'Please add a written comment before submitting.' });
      return;
    }

    const newReview = {
      id: `rev-${selectedEmployeeId}-${CURRENT_MONTH}`,
      employeeId: selectedEmployeeId,
      month: CURRENT_MONTH,
      monthLabel: CURRENT_MONTH_LABEL,
      outputQuality: Number(outputQuality),
      attendance: Number(attendance),
      teamwork: Number(teamwork),
      comment: comment.trim(),
      createdAt: new Date().toISOString(),
      reviewer: MANAGER_USER.name
    };

    onAddReview(newReview);
    const empName = SEED_EMPLOYEES.find((emp) => emp.id === selectedEmployeeId)?.name;
    setSubmitMessage({ type: 'success', text: `Saved ${CURRENT_MONTH_LABEL} review for ${empName}.` });
    setComment('');
    setConsistencyResult(null);

    setTimeout(() => setSubmitMessage(null), 4000);
  };

  // AI Feature 2: HR Assistant Natural Language Query
  const handleAskHrAssistant = async (e?: any, presetQuery?: string) => {
    if (e) e.preventDefault();
    const queryToRun = presetQuery || hrQuery;
    if (!queryToRun.trim()) return;
    if (presetQuery) setHrQuery(presetQuery);

    setHrLoading(true);
    setHrAnswer(null);

    try {
      const compactTeamData = teamStatus.map((emp) => {
        const empReviews = reviews
          .filter((r) => r.employeeId === emp.id)
          .sort((a, b) => b.month.localeCompare(a.month))
          .slice(0, 3)
          .map((r) => ({
            month: r.month,
            avg: getAverageScore(r),
            output: r.outputQuality,
            attendance: r.attendance,
            teamwork: r.teamwork,
            comment: r.comment
          }));

        return {
          name: emp.name,
          dept: emp.department,
          reviewedInDec2026: emp.reviewedThisMonth,
          recentReviews: empReviews
        };
      });

      const prompt = `Current Month: ${CURRENT_MONTH_LABEL} (${CURRENT_MONTH})
Team Data (20 employees):
${JSON.stringify(compactTeamData)}

Manager Question: "${queryToRun}"

Answer in plain, helpful English. Use bullet points if listing multiple people. Be accurate based only on the data provided.`;

      const text = await callGemini({
        prompt,
        systemInstruction:
          'You are an executive HR assistant for Crystal Group. Provide clear, concise, data-backed answers.'
      });

      setHrAnswer(text);
    } catch {
      setHrAnswer('Unable to reach the AI assistant right now. Please try again in a moment.');
    } finally {
      setHrLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Team</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{SEED_EMPLOYEES.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">Reviewed ({CURRENT_MONTH_LABEL})</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{reviewedCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">Pending Check-ins</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{pendingCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* AI Feature 2: HR Assistant */}
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl p-5 sm:p-6 text-white shadow-md">
        <div className="flex items-center gap-2 mb-2">
          <Bot className="w-5 h-5 text-indigo-200" />
          <h2 className="text-base font-bold">AI HR Assistant</h2>
        </div>
        <p className="text-xs sm:text-sm text-indigo-100 mb-4">
          Ask plain-English questions about your 20-person team’s review status, trends, or who needs support.
        </p>

        <form onSubmit={(e) => handleAskHrAssistant(e)} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={hrQuery}
            onChange={(e) => setHrQuery(e.target.value)}
            placeholder='e.g. "Who hasn’t been reviewed this month?" or "Who needs support?"'
            className="flex-1 rounded-xl bg-white/15 border border-white/25 px-4 py-2.5 text-sm text-white placeholder:text-indigo-200 focus:outline-none focus:ring-2 focus:ring-white/60"
          />
          <button
            type="submit"
            disabled={hrLoading}
            className="px-5 py-2.5 rounded-xl bg-white text-indigo-700 font-semibold text-sm hover:bg-indigo-50 transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {hrLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Ask AI
          </button>
        </form>

        <div className="flex flex-wrap gap-2 mt-3">
          {[
            'Who hasn’t been reviewed this month?',
            'Who needs support based on recent scores?',
            'Who are our top performers?'
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => handleAskHrAssistant(null, preset)}
              className="text-xs px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-indigo-50 transition"
            >
              {preset}
            </button>
          ))}
        </div>

        {hrAnswer && (
          <div className="mt-4 bg-white/10 border border-white/20 rounded-xl p-4 text-sm text-white whitespace-pre-line leading-relaxed">
            {hrAnswer}
          </div>
        )}
      </div>

      {/* Main Two-Column Grid: Team List + Review Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 20-Person Team Status */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900">Team Check-in Status</h2>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {['all', 'pending', 'reviewed'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilterStatus(status)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition ${
                      filterStatus === status
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or department..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            {filteredTeam.map((emp) => (
              <div
                key={emp.id}
                onClick={() => {
                  setSelectedEmployeeId(emp.id);
                  setConsistencyResult(null);
                  setSubmitMessage(null);
                }}
                className={`p-4 flex items-center justify-between cursor-pointer transition ${
                  selectedEmployeeId === emp.id ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-bold">
                    {emp.avatar}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{emp.name}</p>
                    <p className="text-xs text-slate-500">
                      {emp.title} • {emp.department}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  {emp.reviewedThisMonth ? (
                    <>
                      <ScoreBadge score={getAverageScore(emp.currentReview)} />
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Reviewed
                      </span>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700">
                      <Clock className="w-3.5 h-3.5" />
                      Pending
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Monthly Review Form + AI Consistency Check */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 h-fit">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Submit Monthly Review</h2>
              <p className="text-xs text-slate-500">{CURRENT_MONTH_LABEL}</p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold">
              1–5 Scale
            </span>
          </div>

          <form onSubmit={handleSubmitReview} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Employee
              </label>
              <select
                value={selectedEmployeeId}
                onChange={(e) => {
                  setSelectedEmployeeId(e.target.value);
                  setConsistencyResult(null);
                }}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {SEED_EMPLOYEES.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.department})
                  </option>
                ))}
              </select>
            </div>

            {/* 3 Score Dimensions */}
            {[
              { label: 'Output Quality', value: outputQuality, setter: setOutputQuality },
              { label: 'Attendance', value: attendance, setter: setAttendance },
              { label: 'Teamwork', value: teamwork, setter: setTeamwork }
            ].map((dim) => (
              <div key={dim.label} className="bg-slate-50 rounded-xl p-3 border border-slate-200/70">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700">{dim.label}</span>
                  <span className="text-xs font-bold text-indigo-600">{dim.value} / 5</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => dim.setter(num)}
                      className={`py-1.5 rounded-lg text-xs font-bold transition ${
                        dim.value === num
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {/* Written Comment */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Manager Feedback Comment
              </label>
              <textarea
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write specific, constructive feedback for this month..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* AI Consistency Check Result */}
            {consistencyResult && (
              <div
                className={`rounded-xl p-3.5 border text-xs space-y-1.5 ${
                  consistencyResult.isConsistent
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  {consistencyResult.isConsistent ? (
                    <>
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Scores & Comment Look Consistent</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>Calibration Flag</span>
                    </>
                  )}
                </div>
                <p>{consistencyResult.flagReason}</p>
                {consistencyResult.suggestion && (
                  <p className="font-medium opacity-90">
                    Suggestion: {consistencyResult.suggestion}
                  </p>
                )}
              </div>
            )}

            {submitMessage && (
              <div
                className={`rounded-xl p-3 text-xs font-medium ${
                  submitMessage.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {submitMessage.text}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCheckConsistency}
                disabled={consistencyLoading}
                className="flex-1 py-2.5 px-4 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {consistencyLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                Check Consistency
              </button>

              <button
                type="submit"
                className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Send className="w-4 h-4" />
                Submit Review
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// EMPLOYEE DASHBOARD
// ============================================================================
function EmployeeDashboard({ employee, reviews }) {
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [trendSummary, setTrendSummary] = useState(null);

  const myReviews = useMemo(() => {
    return reviews
      .filter((r) => r.employeeId === employee.id)
      .sort((a, b) => b.month.localeCompare(a.month));
  }, [reviews, employee.id]);

  const latestAvg = myReviews.length > 0 ? getAverageScore(myReviews[0]) : '—';

  // AI Feature 3: 3-Month Performance Trend Summary
  const handleGenerateSummary = async () => {
    if (myReviews.length === 0) return;
    setSummaryLoading(true);
    setTrendSummary(null);

    try {
      const lastThree = myReviews.slice(0, 3);
      const prompt = `Summarize the last ${lastThree.length} months of performance check-ins for ${employee.name} (${employee.title}, ${employee.department}):

${lastThree
  .map(
    (r) =>
      `- ${r.monthLabel}: Output Quality ${r.outputQuality}/5, Attendance ${r.attendance}/5, Teamwork ${r.teamwork}/5 (Avg ${getAverageScore(r)}). Manager comment: "${r.comment}"`
  )
  .join('\n')}

Provide a warm, encouraging, plain-English summary in 3-4 sentences highlighting key strengths and 1 concrete, actionable growth area.`;

      const text = await callGemini({
        prompt,
        systemInstruction:
          'You are a supportive People & Culture coach. Keep feedback clear, constructive, and motivating.'
      });

      setTrendSummary(text);
    } catch {
      setTrendSummary('Unable to generate your AI trend summary right now. Please try again shortly.');
    } finally {
      setSummaryLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Employee Profile Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-lg font-bold">
            {employee.avatar}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{employee.name}</h2>
            <p className="text-sm text-slate-500">
              {employee.title} • {employee.department}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-slate-50 px-4 py-3 rounded-xl border border-slate-200/70">
          <div>
            <p className="text-xs text-slate-500">Latest Average</p>
            <p className="text-xl font-bold text-indigo-600">{latestAvg} / 5.0</p>
          </div>
          <Award className="w-7 h-7 text-indigo-500" />
        </div>
      </div>

      {/* AI Feature 3: 3-Month Performance Trend Summary */}
      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 rounded-2xl border border-indigo-200/80 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-indigo-900 font-bold text-base">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
              <h3>3-Month AI Performance Trend</h3>
            </div>
            <p className="text-xs sm:text-sm text-indigo-700/80 mt-1">
              Get a plain-English summary of your recent scores, strengths, and next growth step.
            </p>
          </div>

          <button
            onClick={handleGenerateSummary}
            disabled={summaryLoading || myReviews.length === 0}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 shrink-0"
          >
            {summaryLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            Summarize My Trend
          </button>
        </div>

        {trendSummary && (
          <div className="mt-4 bg-white rounded-xl border border-indigo-100 p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {trendSummary}
          </div>
        )}
      </div>

      {/* Timeline View of Monthly Reviews */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-6">
          <Calendar className="w-5 h-5 text-slate-500" />
          <h3 className="text-base font-bold text-slate-900">Monthly Check-in Timeline</h3>
        </div>

        {myReviews.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">No performance reviews recorded yet.</p>
        ) : (
          <div className="relative border-l-2 border-slate-200 ml-3 space-y-6">
            {myReviews.map((rev) => (
              <div key={rev.id} className="relative pl-6">
                <span className="absolute -left-[9px] top-1.5 w-4 h-4 rounded-full bg-indigo-600 border-4 border-white shadow-sm" />

                <div className="bg-slate-50 rounded-xl border border-slate-200/80 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{rev.monthLabel}</h4>
                      <p className="text-xs text-slate-500">Reviewed by {rev.reviewer}</p>
                    </div>
                    <ScoreBadge score={getAverageScore(rev)} />
                  </div>

                  <div className="grid grid-cols-3 gap-2 mb-3">
                    <div className="bg-white rounded-lg p-2.5 border border-slate-200/60 text-center">
                      <p className="text-[11px] text-slate-500">Output Quality</p>
                      <p className="text-sm font-bold text-slate-900 mt-0.5">{rev.outputQuality}/5</p>
                    </div>
                    <div className="bg-white rounded-lg p-2.5 border border-slate-200/60 text-center">
                      <p className="text-[11px] text-slate-500">Attendance</p>
                      <p className="text-sm font-bold text-slate-900 mt-0.5">{rev.attendance}/5</p>
                    </div>
                    <div className="bg-white rounded-lg p-2.5 border border-slate-200/60 text-center">
                      <p className="text-[11px] text-slate-500">Teamwork</p>
                      <p className="text-sm font-bold text-slate-900 mt-0.5">{rev.teamwork}/5</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 text-sm text-slate-700 bg-white rounded-lg p-3 border border-slate-200/60">
                    <MessageSquare className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">{rev.comment}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}