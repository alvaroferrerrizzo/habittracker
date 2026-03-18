import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
    getAuth,
    signInAnonymously,
    signInWithCustomToken,
    onAuthStateChanged
} from 'firebase/auth';
import {
    getFirestore,
    collection,
    doc,
    setDoc,
    onSnapshot,
    query,
    updateDoc,
    deleteDoc,
    addDoc
} from 'firebase/firestore';
import {
    CheckCircle2,
    Circle,
    Plus,
    Calendar,
    BarChart3,
    Settings,
    Flame,
    Trophy,
    MoreVertical,
    Trash2,
    Edit2,
    X,
    ChevronRight,
    ChevronLeft,
    LayoutGrid,
    Info
} from 'lucide-react';

// --- Firebase Configuration ---
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'habit-tracker-pro';

// --- Helpers for Local Dates ---
const getLocalDateString = (date = new Date()) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const getDayFromLocalString = (dateStr) => {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day).getDay();
};

// --- Constants ---
const CATEGORIES = [
    { id: 'health', label: 'Health', color: 'bg-red-500', ring: 'ring-red-500', text: 'text-red-500', icon: '❤️' },
    { id: 'work', label: 'Work', color: 'bg-blue-500', ring: 'ring-blue-500', text: 'text-blue-500', icon: '💼' },
    { id: 'personal', label: 'Personal', color: 'bg-purple-500', ring: 'ring-purple-500', text: 'text-purple-500', icon: '👤' },
    { id: 'fitness', label: 'Fitness', color: 'bg-green-500', ring: 'ring-green-500', text: 'text-green-500', icon: '🏃' },
    { id: 'finance', label: 'Finance', color: 'bg-amber-500', ring: 'ring-amber-500', text: 'text-amber-500', icon: '💰' },
];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function App() {
    const [user, setUser] = useState(null);
    const [habits, setHabits] = useState([]);
    const [activeTab, setActiveTab] = useState('today');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingHabit, setEditingHabit] = useState(null);
    const [selectedDate, setSelectedDate] = useState(getLocalDateString());

    // --- Auth Setup ---
    useEffect(() => {
        const initAuth = async () => {
            try {
                if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
                    await signInWithCustomToken(auth, __initial_auth_token);
                } else {
                    await signInAnonymously(auth);
                }
            } catch (error) {
                console.error("Auth error:", error);
            }
        };
        initAuth();
        const unsubscribe = onAuthStateChanged(auth, setUser);
        return () => unsubscribe();
    }, []);

    // --- Data Subscription ---
    useEffect(() => {
        if (!user) return;
        const habitsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'habits');
        const unsubscribe = onSnapshot(habitsRef, (snapshot) => {
            const habitsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setHabits(habitsData);
        }, (error) => console.error("Firestore error:", error));
        return () => unsubscribe();
    }, [user]);

    // --- Actions ---
    const toggleHabit = async (habitId, date) => {
        const habit = habits.find(h => h.id === habitId);
        if (!habit) return;
        const history = habit.history || {};
        const newHistory = { ...history };
        if (newHistory[date]) delete newHistory[date];
        else newHistory[date] = true;
        const habitRef = doc(db, 'artifacts', appId, 'users', user.uid, 'habits', habitId);
        await updateDoc(habitRef, { history: newHistory });
    };

    const saveHabit = async (habitData) => {
        if (!user) return;
        const habitsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'habits');

        if (editingHabit) {
            const habitRef = doc(db, 'artifacts', appId, 'users', user.uid, 'habits', editingHabit.id);
            await updateDoc(habitRef, habitData);
        } else {
            await addDoc(habitsRef, {
                ...habitData,
                createdAt: new Date().toISOString(),
                history: {}
            });
        }

        closeModal();
    };

    const deleteHabit = async (habitId) => {
        const habitRef = doc(db, 'artifacts', appId, 'users', user.uid, 'habits', habitId);
        await deleteDoc(habitRef);
    };

    const openEditModal = (habit) => {
        setEditingHabit(habit);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setEditingHabit(null);
        setIsModalOpen(false);
    };

    // --- Calculations ---
    const todayHabits = useMemo(() => {
        const dayOfWeek = getDayFromLocalString(selectedDate);
        return habits.filter(h => h.frequency && h.frequency.includes(dayOfWeek));
    }, [habits, selectedDate]);

    const completionRate = todayHabits.length > 0
        ? Math.round((todayHabits.filter(h => h.history?.[selectedDate]).length / todayHabits.length) * 100)
        : 0;

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-24 md:pb-0 md:pl-64">
            {/* Desktop Sidebar */}
            <nav className="hidden md:flex fixed left-0 top-0 h-full w-64 bg-white border-r border-slate-200 flex-col p-6 z-30">
                <div className="flex items-center gap-3 mb-10 px-2">
                    <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                        <CheckCircle2 size={24} />
                    </div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-800">HabitFlow</h1>
                </div>

                <div className="space-y-2 flex-1">
                    <NavItem active={activeTab === 'today'} onClick={() => setActiveTab('today')} icon={<Calendar size={20} />} label="Today" />
                    <NavItem active={activeTab === 'habits'} onClick={() => setActiveTab('habits')} icon={<LayoutGrid size={20} />} label="All Habits" />
                    <NavItem active={activeTab === 'stats'} onClick={() => setActiveTab('stats')} icon={<BarChart3 size={20} />} label="Statistics" />
                </div>

                <div className="mt-auto pt-6 border-t border-slate-100">
                    <div className="p-4 bg-indigo-50 rounded-2xl">
                        <p className="text-xs font-semibold text-indigo-600 mb-1 uppercase tracking-wider">Session ID</p>
                        <p className="text-[10px] text-indigo-400 break-all font-mono leading-tight">
                            {user?.uid || 'Connecting...'}
                        </p>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <main className="max-w-4xl mx-auto p-4 md:p-10">
                {activeTab === 'today' && (
                    <TodayView
                        selectedDate={selectedDate}
                        setSelectedDate={setSelectedDate}
                        habits={todayHabits}
                        onToggle={toggleHabit}
                        completionRate={completionRate}
                        onOpenAdd={() => setIsModalOpen(true)}
                    />
                )}
                {activeTab === 'habits' && (
                    <HabitListView
                        habits={habits}
                        onDelete={deleteHabit}
                        onEdit={openEditModal}
                        onOpenAdd={() => setIsModalOpen(true)}
                    />
                )}
                {activeTab === 'stats' && (
                    <StatsView habits={habits} />
                )}
            </main>

            {/* Mobile Nav */}
            <div className="md:hidden fixed bottom-0 left-0 w-full bg-white border-t border-slate-200 px-6 py-3 flex justify-between items-center z-40">
                <MobileNavItem active={activeTab === 'today'} onClick={() => setActiveTab('today')} icon={<Calendar size={24} />} />
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-indigo-600 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg -mt-10 border-4 border-slate-50"
                >
                    <Plus size={32} />
                </button>
                <MobileNavItem active={activeTab === 'stats'} onClick={() => setActiveTab('stats')} icon={<BarChart3 size={24} />} />
            </div>

            {/* Add Habit Button (Desktop) */}
            <button
                onClick={() => setIsModalOpen(true)}
                className="hidden md:flex fixed bottom-10 right-10 bg-indigo-600 text-white p-4 rounded-full shadow-2xl hover:bg-indigo-700 transition-transform hover:scale-110 active:scale-95 items-center justify-center z-30"
            >
                <Plus size={28} />
            </button>

            {/* Modal */}
            {isModalOpen && (
                <HabitModal
                    onClose={closeModal}
                    onSave={saveHabit}
                    initialHabit={editingHabit}
                />
            )}
        </div>
    );
}

// --- Sub-components ---

function NavItem({ active, onClick, icon, label }) {
    return (
        <button onClick={onClick} className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium transition-all ${active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}>
            {icon} <span>{label}</span>
        </button>
    );
}

function MobileNavItem({ active, onClick, icon }) {
    return <button onClick={onClick} className={`p-2 transition-colors ${active ? 'text-indigo-600' : 'text-slate-400'}`}>{icon}</button>;
}

function TodayView({ selectedDate, setSelectedDate, habits, onToggle, completionRate, onOpenAdd }) {
    const [year, month, day] = selectedDate.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    const dateStr = dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

    const adjustDate = (offset) => {
        const d = new Date(year, month - 1, day);
        d.setDate(d.getDate() + offset);
        setSelectedDate(getLocalDateString(d));
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <header className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                    <h2 className="text-3xl font-extrabold text-slate-800">My Day</h2>
                    <div className="flex items-center gap-2 bg-white rounded-lg p-1 border border-slate-200 shadow-sm">
                        <button onClick={() => adjustDate(-1)} className="p-1 hover:bg-slate-100 rounded"><ChevronLeft size={20} /></button>
                        <span className="text-sm font-semibold px-2">{dateStr}</span>
                        <button onClick={() => adjustDate(1)} className="p-1 hover:bg-slate-100 rounded"><ChevronRight size={20} /></button>
                    </div>
                </div>
                <p className="text-slate-500">Track your daily progress</p>
            </header>

            <div className="bg-indigo-600 rounded-3xl p-6 text-white shadow-xl shadow-indigo-200 flex items-center justify-between overflow-hidden relative">
                <div className="relative z-10">
                    <h3 className="text-xl font-bold mb-1">Daily Progress</h3>
                    <p className="opacity-90 mb-4 text-sm">{habits.filter(h => h.history?.[selectedDate]).length} of {habits.length} habits completed</p>
                    <div className="w-full bg-indigo-500/50 rounded-full h-2 w-48 overflow-hidden">
                        <div className="bg-white h-full transition-all duration-500" style={{ width: `${completionRate}%` }} />
                    </div>
                </div>
                <div className="relative z-10 text-5xl font-black">{completionRate}%</div>
                <div className="absolute -right-4 -bottom-4 opacity-10"><Trophy size={140} /></div>
            </div>

            <div className="space-y-4">
                {habits.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200">
                        <p className="text-slate-400 mb-4">No habits scheduled for this day</p>
                        <button onClick={onOpenAdd} className="bg-indigo-600 text-white px-6 py-2 rounded-full font-bold shadow-md hover:bg-indigo-700">Add Habit</button>
                    </div>
                ) : (
                    habits.map((habit) => (
                        <div key={habit.id} onClick={() => onToggle(habit.id, selectedDate)} className={`group flex items-center justify-between p-5 rounded-2xl transition-all cursor-pointer border ${habit.history?.[selectedDate] ? 'bg-slate-100 border-transparent' : 'bg-white border-slate-200 shadow-sm hover:shadow-md'}`}>
                            <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl shadow-md ${CATEGORIES.find(c => c.id === habit.category)?.color || 'bg-slate-400'}`}>{CATEGORIES.find(c => c.id === habit.category)?.icon || '✨'}</div>
                                <div>
                                    <h4 className={`font-bold text-lg ${habit.history?.[selectedDate] ? 'text-slate-400 line-through' : 'text-slate-800'}`}>{habit.name}</h4>
                                    <div className="flex items-center gap-3 mt-0.5">
                                        <span className="text-xs text-slate-500 font-medium uppercase tracking-wide">{CATEGORIES.find(c => c.id === habit.category)?.label}</span>
                                        {calculateStreak(habit) > 0 && <span className="flex items-center gap-1 text-xs text-orange-600 font-bold"><Flame size={12} fill="currentColor" />{calculateStreak(habit)} Day Streak</span>}
                                    </div>
                                </div>
                            </div>
                            <div className={`transition-colors duration-300 ${habit.history?.[selectedDate] ? 'text-green-500' : 'text-slate-300'}`}>
                                {habit.history?.[selectedDate] ? <CheckCircle2 size={32} strokeWidth={2.5} /> : <Circle size={32} strokeWidth={1.5} />}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

function HabitListView({ habits, onDelete, onEdit, onOpenAdd }) {
    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <header><h2 className="text-3xl font-extrabold text-slate-800">My Habits</h2></header>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {habits.map(habit => (
                    <div key={habit.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative group">
                        <div className="flex justify-between items-start mb-4">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm ${CATEGORIES.find(c => c.id === habit.category)?.color}`}>{CATEGORIES.find(c => c.id === habit.category)?.icon}</div>
                            <div className="flex gap-1">
                                <button onClick={() => onEdit(habit)} className="text-slate-300 hover:text-indigo-600 transition-colors p-2"><Edit2 size={18} /></button>
                                <button onClick={() => onDelete(habit.id)} className="text-slate-300 hover:text-red-500 transition-colors p-2"><Trash2 size={18} /></button>
                            </div>
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 mb-1">{habit.name}</h3>
                        <p className="text-xs text-slate-400 font-semibold mb-4 uppercase tracking-wider">{habit.frequency?.length === 7 ? 'Every day' : `${habit.frequency?.length} days / week`}</p>
                        <div className="flex gap-1.5 mb-2">
                            {DAYS.map((day, idx) => (
                                <div key={idx} className={`w-7 h-7 rounded-lg text-[10px] font-bold flex items-center justify-center border transition-all ${habit.frequency?.includes(idx) ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-300 border-slate-100'}`}>{day[0]}</div>
                            ))}
                        </div>
                    </div>
                ))}
                <button onClick={onOpenAdd} className="bg-slate-100 border-2 border-dashed border-slate-300 rounded-3xl p-6 flex flex-col items-center justify-center gap-3 text-slate-400 hover:text-indigo-600 hover:border-indigo-300 transition-all min-h-[160px]"><Plus size={32} /><span className="font-semibold">Create New Habit</span></button>
            </div>
        </div>
    );
}

function StatsView({ habits }) {
    const totalCheckins = habits.reduce((acc, h) => acc + Object.keys(h.history || {}).length, 0);
    const bestStreak = habits.length > 0 ? Math.max(0, ...habits.map(h => calculateStreak(h))) : 0;

    // Generate last 11 days (Today + previous 10 days)
    const displayDays = useMemo(() => {
        return [...Array(11)].map((_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - (10 - i));
            return getLocalDateString(d);
        });
    }, []);

    return (
        <div className="space-y-8 animate-in fade-in duration-500 max-w-full overflow-hidden">
            <header>
                <h2 className="text-3xl font-extrabold text-slate-800">Analytics</h2>
                <p className="text-slate-500">Your journey over the last 11 days</p>
            </header>

            {/* High Level Stats */}
            <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <p className="text-xs font-bold text-slate-400 mb-1 uppercase tracking-widest">Total Check-ins</p>
                    <div className="text-4xl font-black text-slate-800">{totalCheckins}</div>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <p className="text-xs font-bold text-slate-400 mb-1 uppercase tracking-widest">Best Streak</p>
                    <div className="text-4xl font-black text-orange-600 flex items-center gap-2">
                        {bestStreak}
                        <Flame size={32} fill="currentColor" />
                    </div>
                </div>
            </div>

            {/* Daily Consistency Grid by Habit */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-8">
                <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <BarChart3 size={20} className="text-indigo-600" />
                        Recent Consistency
                    </h3>
                    <div className="flex gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-indigo-600 rounded-full"></div> Done</div>
                        <div className="flex items-center gap-1"><div className="w-2 h-2 border border-slate-300 rounded-full"></div> Missed</div>
                        <div className="flex items-center gap-1"><div className="w-2 h-2 bg-slate-100 rounded-full"></div> Rest</div>
                    </div>
                </div>

                <div className="space-y-10">
                    {habits.length === 0 ? (
                        <div className="text-center py-10 text-slate-400 italic">Add some habits to see your progress!</div>
                    ) : habits.map(habit => {
                        const category = CATEGORIES.find(c => c.id === habit.category);
                        const streak = calculateStreak(habit);
                        const completedCount = Object.keys(habit.history || {}).length;

                        return (
                            <div key={habit.id} className="space-y-4">
                                <div className="flex justify-between items-end">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs ${category?.color}`}>
                                            {category?.icon}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-slate-800 leading-tight">{habit.name}</h4>
                                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{completedCount} completions</p>
                                        </div>
                                    </div>
                                    {streak > 0 && (
                                        <div className="bg-orange-50 px-2 py-1 rounded-lg flex items-center gap-1">
                                            <Flame size={12} className="text-orange-600" fill="currentColor" />
                                            <span className="text-xs font-black text-orange-600">{streak}</span>
                                        </div>
                                    )}
                                </div>

                                {/* 11-Day Heatmap/Grid */}
                                <div className="flex flex-col gap-2">
                                    <div className="flex justify-between w-full gap-2 overflow-x-auto pb-2 scrollbar-hide">
                                        {displayDays.map((date, idx) => {
                                            const isDone = !!habit.history?.[date];
                                            const isToday = date === getLocalDateString();
                                            const dayOfWeek = getDayFromLocalString(date);
                                            const isScheduled = habit.frequency?.includes(dayOfWeek);

                                            return (
                                                <div key={date} className="flex flex-col items-center gap-1 flex-1 min-w-[24px]">
                                                    <div
                                                        className={`w-full aspect-square rounded-lg transition-all ${isDone
                                                            ? `${category?.color} shadow-sm`
                                                            : isScheduled
                                                                ? `bg-white border-2 border-slate-100`
                                                                : `bg-slate-100`
                                                            } ${isToday ? 'ring-2 ring-slate-800 ring-offset-2' : ''}`}
                                                        title={date}
                                                    />
                                                    <span className={`text-[9px] font-bold ${isToday ? 'text-slate-800' : 'text-slate-300'}`}>
                                                        {isToday ? 'T' : (idx % 2 === 0 ? date.split('-')[2] : '')}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

function HabitModal({ onClose, onSave, initialHabit }) {
    const [name, setName] = useState(initialHabit?.name || '');
    const [category, setCategory] = useState(initialHabit?.category || CATEGORIES[0].id);
    const [frequency, setFrequency] = useState(initialHabit?.frequency || [0, 1, 2, 3, 4, 5, 6]);
    const toggleDay = (day) => setFrequency(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]);

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <h2 className="text-xl font-bold text-slate-800">{initialHabit ? 'Edit Habit' : 'New Habit'}</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 bg-white p-1 rounded-full shadow-sm border border-slate-200"><X size={20} /></button>
                </div>
                <div className="p-8 space-y-8">
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Habit Name</label>
                        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Read for 30 mins" className="w-full text-2xl font-bold border-none focus:ring-0 placeholder-slate-200 p-0" />
                    </div>
                    <div className="space-y-3">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Category</label>
                        <div className="grid grid-cols-5 gap-3">
                            {CATEGORIES.map(cat => (
                                <button key={cat.id} onClick={() => setCategory(cat.id)} className={`flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all ${category === cat.id ? `border-slate-800 bg-slate-800 text-white shadow-lg` : 'border-slate-100 hover:border-slate-300 text-slate-400'}`}><span className="text-xl">{cat.icon}</span></button>
                            ))}
                        </div>
                    </div>
                    <div className="space-y-3">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Frequency</label>
                        <div className="flex justify-between">
                            {DAYS.map((day, idx) => (
                                <button key={idx} onClick={() => toggleDay(idx)} className={`w-10 h-10 rounded-xl font-bold text-sm border transition-all ${frequency.includes(idx) ? 'bg-slate-800 text-white border-slate-800 shadow-md' : 'bg-white text-slate-400 border-slate-100 hover:border-slate-300'}`}>{day[0]}</button>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="p-6 bg-slate-50 flex gap-3">
                    <button onClick={onClose} className="flex-1 py-4 font-bold text-slate-500 hover:text-slate-700 bg-white border border-slate-200 rounded-2xl shadow-sm">Cancel</button>
                    <button onClick={() => onSave({ name, category, frequency })} disabled={!name || frequency.length === 0} className="flex-1 py-4 font-bold bg-indigo-600 text-white rounded-2xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-50 disabled:shadow-none transition-all">
                        {initialHabit ? 'Save Changes' : 'Start Habit'}
                    </button>
                </div>
            </div>
        </div>
    );
}

function calculateStreak(habit) {
    if (!habit.history) return 0;
    const history = habit.history;
    const todayStr = getLocalDateString();
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayStr = getLocalDateString(yesterdayDate);
    if (!history[todayStr] && !history[yesterdayStr]) return 0;
    let streak = 0;
    let checkDate = new Date();
    if (!history[todayStr]) checkDate.setDate(checkDate.getDate() - 1);

    while (true) {
        const s = getLocalDateString(checkDate);
        if (history[s]) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
        } else break;
    }
    return streak;
}