import React, { useState, useEffect } from 'react';
import MyCalendar from './components/MyCalendar';
import GroupSchedule from './components/GroupSchedule';
import { useLocalStorage } from './hooks/useLocalStorage';

function App() {
  const [events, setEvents] = useLocalStorage('my_calendar_events', []);
  const [activeTab, setActiveTab] = useState('personal');
  const [isDarkMode, setIsDarkMode] = useLocalStorage('theme_dark', false);

  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add('bg-slate-900', 'text-slate-200');
      document.body.classList.remove('bg-slate-50', 'text-slate-800');
    } else {
      document.body.classList.add('bg-slate-50', 'text-slate-800');
      document.body.classList.remove('bg-slate-900', 'text-slate-200');
    }
  }, [isDarkMode]);

  return (
    <div className="min-h-screen font-sans transition-colors duration-500 ease-in-out">
      <header
        className={`sticky top-0 z-50 backdrop-blur-md border-b ${
          isDarkMode
            ? 'bg-slate-900/80 border-slate-800'
            : 'bg-white/80 border-slate-200'
        } transition-colors duration-500`}
      >
        {/* 로고를 왼쪽으로 밀착시키기 위해 mx-auto 대신 px-6 사용 */}
        <div className="w-full px-6 py-4 flex flex-wrap gap-4 items-center justify-between">
          <h1 className="text-2xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-cyan-500">
            Gunee Scheduler
          </h1>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`text-xl p-2.5 rounded-full transition-all duration-300 hover:scale-110 ${
                isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-700 text-yellow-300'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
              title="테마 변경"
            >
              {isDarkMode ? '🌙' : '☀️'}
            </button>
            <div className="flex gap-2 bg-slate-200/50 dark:bg-slate-800 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('personal')}
                className={`px-5 py-2 rounded-lg font-semibold text-sm transition-all duration-300 ${
                  activeTab === 'personal'
                    ? 'bg-white dark:bg-slate-600 shadow-sm text-blue-600 dark:text-white'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                내 캘린더
              </button>
              <button
                onClick={() => setActiveTab('group')}
                className={`px-5 py-2 rounded-lg font-semibold text-sm transition-all duration-300 ${
                  activeTab === 'group'
                    ? 'bg-white dark:bg-slate-600 shadow-sm text-blue-600 dark:text-white'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                그룹 스케줄링
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-screen-2xl mx-auto mt-4 p-4">
        {activeTab === 'personal' ? (
          <MyCalendar
            events={events}
            setEvents={setEvents}
            isDarkMode={isDarkMode}
          />
        ) : (
          <GroupSchedule myEvents={events} isDarkMode={isDarkMode} />
        )}
      </main>
    </div>
  );
}

export default App;
