import React, { useState, useEffect, useMemo } from 'react';
import { Share } from '@capacitor/share';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { SplashScreen as CapacitorSplashScreen } from '@capacitor/splash-screen';
import {
    CheckCircle2,
    Circle,
    Plus,
    Calendar,
    BarChart3,
    Flame,
    Trophy,
    Trash2,
    Edit2,
    X,
    ChevronRight,
    ChevronLeft,
    LayoutGrid,
    Download,
    Settings,
    AlertTriangle,
    Upload,
    Database,
    Lock,
    Zap
} from 'lucide-react';

// --- Local Storage Helpers ---
const LOCAL_STORAGE_KEY = 'habitflow_habits';

const loadHabitsFromLocalStorage = () => {
    try {
        const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch {
        return [];
    }
};

const saveHabitsToLocalStorage = (habits) => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(habits));
};

const clearAllStorage = () => {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
};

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
    const [habits, setHabits] = useState([]);
    const [activeTab, setActiveTab] = useState('today');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingHabit, setEditingHabit] = useState(null);
    const [selectedDate, setSelectedDate] = useState(getLocalDateString());
    const [showSettings, setShowSettings] = useState(false);
    const [showClearConfirm, setShowClearConfirm] = useState(false);
    const [showSplash, setShowSplash] = useState(true);

    // --- Load habits on mount ---
    useEffect(() => {
        setHabits(loadHabitsFromLocalStorage());

        // Hide native splash screen
        const hideNativeSplash = async () => {
            await CapacitorSplashScreen.hide();
        };
        hideNativeSplash();

        // Check for splash screen
        const hasSeenSplash = localStorage.getItem('habitflow_intro_seen');
        if (hasSeenSplash) {
            setShowSplash(false);
        }
    }, []);

    const handleSplashComplete = () => {
        localStorage.setItem('habitflow_intro_seen', 'true');
        setShowSplash(false);
    };

    // --- Actions ---
    const toggleHabit = (habitId, date) => {
        const habit = habits.find(h => h.id === habitId);
        if (!habit) return;
        const history = habit.history || {};
        const newHistory = { ...history };
        if (newHistory[date]) delete newHistory[date];
        else newHistory[date] = true;

        const updatedHabits = habits.map(h =>
            h.id === habitId ? { ...h, history: newHistory } : h
        );
        setHabits(updatedHabits);
        saveHabitsToLocalStorage(updatedHabits);
    };

    const saveHabit = (habitData) => {
        let updatedHabits;

        if (editingHabit) {
            updatedHabits = habits.map(h =>
                h.id === editingHabit.id ? { ...h, ...habitData } : h
            );
        } else {
            const newHabit = {
                ...habitData,
                id: `habit-${Date.now()}`,
                createdAt: new Date().toISOString(),
                history: {}
            };
            updatedHabits = [...habits, newHabit];
        }

        setHabits(updatedHabits);
        saveHabitsToLocalStorage(updatedHabits);
        closeModal();
    };

    const deleteHabit = (habitId) => {
        const updatedHabits = habits.filter(h => h.id !== habitId);
        setHabits(updatedHabits);
        saveHabitsToLocalStorage(updatedHabits);
    };

    const openEditModal = (habit) => {
        setEditingHabit(habit);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setEditingHabit(null);
        setIsModalOpen(false);
    };

    // --- Export / Clear ---
    const exportToJson = async () => {
        const data = {
            exportedAt: new Date().toISOString(),
            habits: habits
        };
        const jsonString = JSON.stringify(data, null, 2);
        const fileName = `habitflow-backup-${getLocalDateString()}.json`;

        try {
            // Write the file to the cache directory
            await Filesystem.writeFile({
                path: fileName,
                data: jsonString,
                directory: Directory.Cache,
                encoding: Encoding.UTF8,
            });

            // Share the file
            await Share.share({
                title: 'HabitFlow Backup',
                text: 'Here is your HabitFlow backup data.',
                url: await Filesystem.getUri({
                    directory: Directory.Cache,
                    path: fileName,
                }).then((result) => result.uri),
                dialogTitle: 'Export Backup',
            });

        } catch (err) {
            console.error('Export failed:', err);
            // Fallback for web/desktop
            const blob = new Blob([jsonString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
    };

    const handleClearAll = () => {
        clearAllStorage();
        setHabits([]);
        setShowClearConfirm(false);
        setShowSettings(false);
    };

    const handleImport = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (data.habits && Array.isArray(data.habits)) {
                    // Merge logic: Overwrite existing habits with same ID, add new ones
                    const currentHabitsMap = new Map(habits.map(h => [h.id, h]));
                    data.habits.forEach(h => currentHabitsMap.set(h.id, h));
                    const mergedHabits = Array.from(currentHabitsMap.values());

                    setHabits(mergedHabits);
                    saveHabitsToLocalStorage(mergedHabits);
                    alert('Data imported successfully!');
                    setShowSettings(false);
                } else {
                    alert('Invalid file format. Please upload a valid JSON backup.');
                }
            } catch (error) {
                console.error("Import error:", error);
                alert('Error parsing file. Please ensure it is a valid JSON.');
            }
        };
        reader.readAsText(file);
    };

    // --- Calculations ---
    const todayHabits = useMemo(() => {
        const dayOfWeek = getDayFromLocalString(selectedDate);
        return habits.filter(h => h.frequency && h.frequency.includes(dayOfWeek));
    }, [habits, selectedDate]);

    const completionRate = todayHabits.length > 0
        ? Math.round((todayHabits.filter(h => h.history?.[selectedDate]).length / todayHabits.length) * 100)
        : 0;

    // --- Storage Usage ---
    const [storageUsage, setStorageUsage] = useState('0 KB');

    useEffect(() => {
        const calculateUsage = () => {
            const data = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (data) {
                const bytes = new Blob([data]).size;
                setStorageUsage(`${(bytes / 1024).toFixed(2)} KB`);
            } else {
                setStorageUsage('0 KB');
            }
        };
        calculateUsage();
    }, [habits]); // Recalculate when habits change

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-24 md:pb-0 md:pl-64">
            {showSplash && <SplashScreen onComplete={handleSplashComplete} />}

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

                <div className="mt-auto pt-6 border-t border-slate-100 space-y-2">
                    <button
                        onClick={() => setShowSettings(true)}
                        className="w-full flex items-center gap-4 px-4 py-3 rounded-xl font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-all"
                    >
                        <Settings size={20} /> <span>Settings</span>
                    </button>
                    <div className="p-4 bg-slate-100 rounded-2xl">
                        <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">Storage</p>
                        <p className="text-[10px] text-slate-400 font-medium">
                            {habits.length} habits · {storageUsage} used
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
            <div className="md:hidden fixed bottom-0 left-0 w-full bg-white border-t border-slate-200 px-4 py-3 flex justify-between items-center z-40">
                <MobileNavItem active={activeTab === 'today'} onClick={() => setActiveTab('today')} icon={<Calendar size={24} />} />
                <MobileNavItem active={false} onClick={() => setShowSettings(true)} icon={<Settings size={24} />} />
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-indigo-600 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg -mt-10 border-4 border-slate-50"
                >
                    <Plus size={32} />
                </button>
                <MobileNavItem active={activeTab === 'habits'} onClick={() => setActiveTab('habits')} icon={<LayoutGrid size={24} />} />
                <MobileNavItem active={activeTab === 'stats'} onClick={() => setActiveTab('stats')} icon={<BarChart3 size={24} />} />
            </div>

            {/* Add Habit Button (Desktop) */}
            <button
                onClick={() => setIsModalOpen(true)}
                className="hidden md:flex fixed bottom-10 right-10 bg-indigo-600 text-white p-4 rounded-full shadow-2xl hover:bg-indigo-700 transition-transform hover:scale-110 active:scale-95 items-center justify-center z-30"
            >
                <Plus size={28} />
            </button>

            {/* Habit Modal */}
            {isModalOpen && (
                <HabitModal
                    onClose={closeModal}
                    onSave={saveHabit}
                    initialHabit={editingHabit}
                />
            )}

            {/* Settings Modal */}
            {showSettings && (
                <SettingsModal
                    onClose={() => setShowSettings(false)}
                    onExport={exportToJson}
                    onImport={handleImport}
                    onClearAll={() => setShowClearConfirm(true)}
                    habitCount={habits.length}
                    storageUsage={storageUsage}
                />
            )}

            {/* Clear Confirmation Modal */}
            {showClearConfirm && (
                <ClearConfirmModal
                    onClose={() => setShowClearConfirm(false)}
                    onConfirm={handleClearAll}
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

function SettingsModal({ onClose, onExport, onImport, onClearAll, habitCount, storageUsage }) {
    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <h2 className="text-xl font-bold text-slate-800">Settings</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 bg-white p-1 rounded-full shadow-sm border border-slate-200"><X size={20} /></button>
                </div>
                <div className="p-6 space-y-4">
                    {/* Storage Info */}
                    <div className="bg-slate-50 rounded-2xl p-4">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Storage Info</p>
                        <p className="text-slate-600">{habitCount} habit{habitCount !== 1 ? 's' : ''} stored locally on this device</p>
                        <p className="text-xs text-slate-400 mt-1">Used space: <strong>{storageUsage}</strong></p>
                        <p className="text-xs text-slate-400 mt-1">Data is saved to your browser's local storage</p>
                    </div>

                    {/* Upgrade Warning */}
                    <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={20} />
                            <div>
                                <h4 className="font-bold text-amber-800 text-sm mb-1">Important Upgrade Notice</h4>
                                <p className="text-xs text-amber-700 leading-relaxed">
                                    Because HabitFlow stores all data locally, it will be lost during upgrades.
                                    Remember to <strong>DOWNLOAD</strong> your data before you upgrade so you can <strong>IMPORT</strong> it on the newer version.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Export Button */}
                    <button
                        onClick={onExport}
                        className="w-full flex items-center justify-center gap-3 p-4 bg-indigo-600 text-white rounded-2xl font-semibold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
                    >
                        <Download size={20} />
                        Export / Download Data
                    </button>

                    {/* Import Button */}
                    <div className="relative">
                        <input
                            type="file"
                            accept=".json"
                            onChange={onImport}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <button
                            className="w-full flex items-center justify-center gap-3 p-4 bg-indigo-50 text-indigo-700 rounded-2xl font-semibold hover:bg-indigo-100 transition-colors"
                        >
                            <Upload size={20} />
                            Import Data from JSON
                        </button>
                    </div>

                    {/* Clear All Button */}
                    <button
                        onClick={onClearAll}
                        className="w-full flex items-center justify-center gap-3 p-4 bg-red-50 text-red-600 rounded-2xl font-semibold hover:bg-red-100 transition-colors"
                    >
                        <Trash2 size={20} />
                        Clear All Data
                    </button>
                </div>
            </div>
        </div>
    );
}

function ClearConfirmModal({ onClose, onConfirm }) {
    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                <div className="p-6 text-center">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <AlertTriangle size={32} className="text-red-600" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-800 mb-2">Clear All Data?</h2>
                    <p className="text-slate-500 mb-6">This will permanently delete all your habits and history on this device. This action cannot be undone.</p>
                    <div className="flex gap-3">
                        <button
                            onClick={onClose}
                            className="flex-1 py-3 font-bold text-slate-500 bg-slate-100 rounded-2xl hover:bg-slate-200 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={onConfirm}
                            className="flex-1 py-3 font-bold text-white bg-red-600 rounded-2xl hover:bg-red-700 transition-colors"
                        >
                            Delete All
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function TodayView({ selectedDate, setSelectedDate, habits, onToggle, completionRate, onOpenAdd }) {
    const [year, month, day] = selectedDate.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    const dateStr = dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const todayStr = getLocalDateString(new Date());

    const adjustDate = (offset) => {
        const d = new Date(year, month - 1, day);
        d.setDate(d.getDate() + offset);
        const newDateStr = getLocalDateString(d);
        if (newDateStr > todayStr) return; // Prevent future navigation
        setSelectedDate(newDateStr);
    };

    const isToday = selectedDate === todayStr;

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <header className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                    <h2 className="text-3xl font-extrabold text-slate-800">My Day</h2>
                    <div className="flex items-center gap-2 bg-white rounded-lg p-1 border border-slate-200 shadow-sm">
                        <button onClick={() => adjustDate(-1)} className="p-1 hover:bg-slate-100 rounded"><ChevronLeft size={20} /></button>
                        <span className="text-sm font-semibold px-2">{dateStr}</span>
                        <button
                            onClick={() => adjustDate(1)}
                            disabled={isToday}
                            className={`p-1 rounded transition-colors ${isToday ? 'opacity-30 cursor-not-allowed' : 'hover:bg-slate-100 cursor-pointer'}`}
                        ><ChevronRight size={20} /></button>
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

function SplashScreen({ onComplete }) {
    const features = [
        { icon: <Database size={32} className="text-white" />, title: "Fully Local", desc: "No internet required. Your data stays on your device." },
        { icon: <Lock size={32} className="text-white" />, title: "100% Private", desc: "Nothing leaves your device. Total privacy by design." },
        { icon: <Zap size={32} className="text-white" />, title: "Simply Free", desc: "No ads. No tracking. Just building habits." }
    ];

    return (
        <div className="fixed inset-0 bg-indigo-600 z-[100] flex flex-col items-center justify-center p-8 text-white animate-in fade-in duration-500">
            <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center text-indigo-600 shadow-2xl mb-8 animate-bounce">
                <CheckCircle2 size={48} />
            </div>
            <h1 className="text-4xl font-extrabold mb-2 tracking-tight">HabitFlow</h1>
            <p className="text-indigo-200 mb-12 text-lg font-medium">Build better habits, privately.</p>

            <div className="space-y-6 w-full max-w-sm mb-12">
                {features.map((f, i) => (
                    <div key={i} className="flex items-center gap-4 bg-indigo-500/30 p-4 rounded-2xl backdrop-blur-sm border border-indigo-400/30">
                        <div className="p-2 bg-indigo-500 rounded-xl">{f.icon}</div>
                        <div>
                            <h3 className="font-bold text-lg">{f.title}</h3>
                            <p className="text-indigo-100 text-sm leading-tight">{f.desc}</p>
                        </div>
                    </div>
                ))}
            </div>

            <button
                onClick={onComplete}
                className="w-full max-w-sm bg-white text-indigo-600 py-4 rounded-2xl font-bold text-xl shadow-xl hover:bg-indigo-50 transition-transform active:scale-95"
            >
                Get Started
            </button>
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
