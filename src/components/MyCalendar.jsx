import React, { useState } from 'react';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import withDragAndDrop from 'react-big-calendar/lib/addons/dragAndDrop';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css';
import OcrUploader from './OcrUploader';
import { useLocalStorage } from '../hooks/useLocalStorage';

const localizer = momentLocalizer(moment);
const DnDCalendar = withDragAndDrop(Calendar);

moment.updateLocale('ko', {
  weekdaysShort: ['일', '월', '화', '수', '목', '금', '토'],
  months: [
    '1월',
    '2월',
    '3월',
    '4월',
    '5월',
    '6월',
    '7월',
    '8월',
    '9월',
    '10월',
    '11월',
    '12월',
  ],
});

const messages = {
  today: '오늘',
  previous: '이전',
  next: '다음',
  month: '월간',
  day: '일간',
  date: '날짜',
  time: '시간',
  event: '일정',
};

const COLORS = [
  { name: '빨강', hex: '#ef4444', bg: 'rgba(239, 68, 68, 0.25)' },
  { name: '주황', hex: '#f97316', bg: 'rgba(249, 115, 22, 0.25)' },
  { name: '노랑', hex: '#eab308', bg: 'rgba(234, 179, 8, 0.25)' },
  { name: '초록', hex: '#22c55e', bg: 'rgba(34, 197, 94, 0.25)' },
  { name: '파랑', hex: '#3b82f6', bg: 'rgba(59, 130, 246, 0.25)' },
  { name: '회색', hex: '#64748b', bg: 'rgba(100, 116, 139, 0.25)' },
];

const timeToMins = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const minsToTime = (m) => {
  let h = Math.floor(m / 60);
  let mins = m % 60;
  if (h >= 24) {
    h = 23;
    mins = 59;
  }
  return `${String(h).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
};

export default function MyCalendar({ events, setEvents, isDarkMode }) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentView, setCurrentView] = useState('month');

  const [quickTitle, setQuickTitle] = useState('');
  const [quickStartTime, setQuickStartTime] = useState('09:00');
  const [quickEndTime, setQuickEndTime] = useState('10:00');
  const [quickColor, setQuickColor] = useState(COLORS[4].hex);

  const [todos, setTodos] = useLocalStorage('gunee_todos', {});
  const [memos, setMemos] = useLocalStorage('gunee_memos', {});
  const [newTodo, setNewTodo] = useState('');
  const [todoColor, setTodoColor] = useState(COLORS[2].hex);

  const dateKey = moment(selectedDate).format('YYYY-MM-DD');
  const currentMemo = memos[dateKey] || '';
  const currentTodos = todos[dateKey] || [];

  const minTime = new Date();
  minTime.setHours(8, 0, 0);
  const maxTime = new Date();
  maxTime.setHours(23, 0, 0);

  let combinedEvents = [...events];

  if (currentView === 'month') {
    Object.keys(todos).forEach((dateStr) => {
      todos[dateStr].forEach((todo) => {
        const todoDate = moment(dateStr, 'YYYY-MM-DD').toDate();
        combinedEvents.push({
          id: todo.id,
          title: `[할일] ${todo.text}`,
          start: todoDate,
          end: todoDate,
          allDay: true,
          isTodo: true,
          checked: todo.checked,
          color: todo.color || COLORS[2].hex,
          dateStr: dateStr,
        });
      });
    });
  }

  const handleSelectSlot = ({ start, end, action }) => {
    setSelectedDate(start);
    if (action === 'click') return;
    const newStartStr = moment(start).format('HH:mm');
    setQuickStartTime(newStartStr);
    let adjustedEnd = moment(end);
    if (currentView === 'month' && action === 'select') {
      adjustedEnd = adjustedEnd.subtract(1, 'milliseconds');
    }
    const newEndStr = adjustedEnd.format('HH:mm');
    if (timeToMins(newStartStr) >= timeToMins(newEndStr)) {
      setQuickEndTime(minsToTime(timeToMins(newStartStr) + 60));
    } else {
      setQuickEndTime(newEndStr);
    }
  };

  const onEventDrop = ({ event, start, end }) => {
    if (event.isTodo) return;
    if (window.confirm(`'${event.title}' 일정을 이 날짜로 복사하시겠습니까?`)) {
      setEvents([
        ...events,
        {
          ...event,
          id: Date.now(),
          start: new Date(start),
          end: new Date(end),
        },
      ]);
    }
  };

  const handleSelectEvent = (clickedEvent) => {
    if (clickedEvent.isTodo) {
      handleToggleTodo(clickedEvent.id, clickedEvent.dateStr);
      return;
    }
    if (window.confirm(`'${clickedEvent.title}' 일정을 삭제하시겠습니까?`)) {
      setEvents(events.filter((e) => e.id !== clickedEvent.id));
    }
  };

  const handleStartTimeChange = (e) => {
    const newStart = e.target.value;
    setQuickStartTime(newStart);
    if (timeToMins(newStart) >= timeToMins(quickEndTime)) {
      setQuickEndTime(minsToTime(timeToMins(newStart) + 60));
    }
  };

  const handleQuickAddEvent = (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const [startHour, startMin] = quickStartTime.split(':').map(Number);
    const [endHour, endMin] = quickEndTime.split(':').map(Number);
    const start = new Date(selectedDate);
    start.setHours(startHour, startMin, 0);
    const end = new Date(selectedDate);
    end.setHours(endHour, endMin, 0);
    setEvents([
      ...events,
      { id: Date.now(), title: quickTitle, start, end, color: quickColor },
    ]);
    setQuickTitle('');
  };

  const eventPropGetter = (event) => {
    const colorObj = COLORS.find((c) => c.hex === event.color) || COLORS[4];
    if (event.isTodo) {
      const todoColorObj =
        COLORS.find((c) => c.hex === event.color) || COLORS[2];
      return {
        className: event.checked
          ? 'opacity-40 line-through grayscale'
          : 'shadow-sm',
        style: {
          backgroundColor: todoColorObj.bg,
          color: isDarkMode ? todoColorObj.hex : '#1e293b',
          border: 'none',
          borderLeft: `4px solid ${todoColorObj.hex}`,
          borderRadius: '6px',
        },
      };
    }
    return {
      className: 'shadow-sm',
      style: {
        backgroundColor: event.color || colorObj.hex,
        border: 'none',
        borderRadius: '6px',
        color: '#ffffff',
      },
    };
  };

  const handleAddTodo = (e) => {
    e.preventDefault();
    if (!newTodo.trim()) return;
    const newTodoItem = {
      id: Date.now(),
      text: newTodo,
      checked: false,
      color: todoColor,
    };
    setTodos({ ...todos, [dateKey]: [...currentTodos, newTodoItem] });
    setNewTodo('');
  };

  const handleToggleTodo = (todoId, targetDateStr = null) => {
    const targetDate = targetDateStr || dateKey;
    const targetTodos = todos[targetDate] || [];
    const updatedTodos = targetTodos.map((todo) =>
      todo.id === todoId ? { ...todo, checked: !todo.checked } : todo
    );
    setTodos({ ...todos, [targetDate]: updatedTodos });
  };

  const handleDeleteTodo = (todoId) => {
    setTodos({
      ...todos,
      [dateKey]: currentTodos.filter((todo) => todo.id !== todoId),
    });
  };

  const exportJSON = () => {
    const dataStr = JSON.stringify(events, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'gunee_calendar.json';
    link.click();
  };

  const importJSON = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target.result).map((ev) => ({
          ...ev,
          start: new Date(ev.start),
          end: new Date(ev.end),
        }));
        setEvents(imported);
      } catch (error) {
        alert('잘못된 파일입니다.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col gap-4">
      <style>{`
        .rbc-month-view { flex: 1 1 0 !important; border-radius: 1rem; border: ${
          isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0'
        }; overflow: hidden; background-color: ${
        isDarkMode ? '#1e293b' : '#ffffff'
      }; }
        .rbc-header { padding: 10px 0 !important; font-weight: 700 !important; color: ${
          isDarkMode ? '#cbd5e1' : '#475569'
        }; border-bottom: ${
        isDarkMode ? '1px solid #334155' : '1px solid #f1f5f9'
      } !important; }
        .rbc-day-bg + .rbc-day-bg { border-left: ${
          isDarkMode ? '1px solid #334155' : '1px solid #f8fafc'
        } !important; }
        .rbc-month-row + .rbc-month-row { border-top: ${
          isDarkMode ? '1px solid #334155' : '1px solid #f8fafc'
        } !important; }
        .rbc-today { background-color: ${
          isDarkMode ? '#0f172a' : '#f8fafc'
        } !important; }
        .rbc-off-range-bg { background-color: transparent !important; }
        .rbc-month-row { overflow-y: auto !important; flex: 1 1 0 !important; min-height: 75px !important; }
        .rbc-row-content { z-index: 1 !important; }
        .rbc-event { min-height: 18px !important; line-height: 18px !important; padding: 2px 6px !important; font-size: 11px !important; margin-bottom: 2px !important; font-weight: 500; }
        .rbc-show-more { display: none !important; }
        .rbc-toolbar button { color: ${
          isDarkMode ? '#f1f5f9' : '#334155'
        } !important; }
        .rbc-toolbar button:hover { background-color: ${
          isDarkMode ? '#334155' : '#f1f5f9'
        } !important; }
        .rbc-toolbar button.rbc-active { background-color: ${
          isDarkMode ? '#475569' : '#e2e8f0'
        } !important; color: ${isDarkMode ? '#ffffff' : '#0f172a'} !important; }
      `}</style>

      {/* 헤더 및 툴바 영역 */}
      <div className="flex flex-wrap justify-between items-center gap-3 px-2">
        <h2
          className={`text-2xl font-extrabold tracking-tight ${
            isDarkMode ? 'text-white' : 'text-slate-900'
          }`}
        >
          내 일정표
        </h2>

        {/* 통일된 3가지 버튼 (이미지 인식 / 백업 다운로드 / 파일 가져오기) */}
        <div className="flex flex-wrap gap-2.5 items-center">
          <OcrUploader
            onAddEvent={(newEvent) => setEvents([...events, newEvent])}
            isDarkMode={isDarkMode}
          />

          <button
            onClick={exportJSON}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 flex items-center gap-2 border ${
              isDarkMode
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-sm'
            }`}
          >
            <span>📥</span>
            <span>백업 다운로드</span>
          </button>

          <label
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer flex items-center gap-2 border ${
              isDarkMode
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-sm'
            }`}
          >
            <span>📤</span>
            <span>파일 가져오기</span>
            <input
              type="file"
              accept=".json"
              onChange={importJSON}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-6">
        <div
          className={`h-[80vh] min-h-[600px] w-full xl:w-3/5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none p-1 flex flex-col ${
            isDarkMode
              ? 'bg-slate-800 border border-slate-700'
              : 'bg-white border border-slate-100'
          }`}
        >
          <DnDCalendar
            localizer={localizer}
            events={combinedEvents}
            eventPropGetter={eventPropGetter}
            messages={messages}
            min={minTime}
            max={maxTime}
            step={30}
            timeslots={2}
            selectable={true}
            onSelectSlot={handleSelectSlot}
            onSelectEvent={handleSelectEvent}
            onEventDrop={onEventDrop}
            onNavigate={setSelectedDate}
            onView={setCurrentView}
            defaultView="month"
            views={['month', 'day']}
            resizable={false}
            style={{ flex: 1, border: 'none' }}
          />
        </div>

        <div
          className={`w-full xl:w-2/5 h-[80vh] min-h-[600px] flex flex-col gap-4 p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none ${
            isDarkMode
              ? 'bg-slate-800 border border-slate-700'
              : 'bg-white border border-slate-100'
          }`}
        >
          <div className="flex-1 flex flex-col overflow-hidden min-h-[200px]">
            <div className="flex justify-between items-center mb-3">
              <h3
                className={`font-bold text-lg ${
                  isDarkMode ? 'text-white' : 'text-slate-800'
                }`}
              >
                {moment(selectedDate).format('M월 D일')} 할 일
              </h3>
              <div className="flex gap-1.5 bg-slate-100 dark:bg-slate-700 p-1.5 rounded-full">
                {COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setTodoColor(c.hex)}
                    className={`w-4 h-4 rounded-full transition-transform hover:scale-110 ${
                      todoColor === c.hex
                        ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-800 scale-110'
                        : ''
                    }`}
                    style={{ backgroundColor: c.hex }}
                    title={c.name}
                  />
                ))}
              </div>
            </div>

            <form onSubmit={handleAddTodo} className="flex gap-2 mb-2">
              <input
                type="text"
                value={newTodo}
                onChange={(e) => setNewTodo(e.target.value)}
                placeholder="해야 할 일을 입력하세요"
                className={`flex-1 px-4 py-2.5 rounded-xl text-sm border-transparent focus:ring-2 focus:ring-blue-500/50 transition-all ${
                  isDarkMode
                    ? 'bg-slate-900 text-white placeholder-slate-500'
                    : 'bg-slate-50 text-slate-800 placeholder-slate-400'
                }`}
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 shadow-md shadow-blue-600/30"
              >
                추가
              </button>
            </form>

            <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-2">
              {currentTodos.length === 0 ? (
                <p className="text-slate-400 text-sm text-center mt-6">
                  등록된 할 일이 없습니다.
                </p>
              ) : (
                currentTodos.map((todo) => {
                  const tColor =
                    COLORS.find((c) => c.hex === todo.color) || COLORS[2];
                  return (
                    <div
                      key={todo.id}
                      className={`flex items-center justify-between p-3 rounded-xl transition-all ${
                        isDarkMode
                          ? 'bg-slate-700/60 hover:bg-slate-700'
                          : 'bg-slate-50 hover:bg-slate-100'
                      }`}
                      style={{ borderLeft: `4px solid ${tColor.hex}` }}
                    >
                      <label className="flex items-center gap-3 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={todo.checked}
                          onChange={() => handleToggleTodo(todo.id)}
                          className="w-5 h-5 rounded-md border-slate-300 text-blue-500 focus:ring-blue-500 cursor-pointer"
                        />
                        <span
                          className={`text-sm font-medium ${
                            todo.checked
                              ? 'line-through text-slate-400'
                              : isDarkMode
                              ? 'text-slate-100'
                              : 'text-slate-700'
                          }`}
                        >
                          {todo.text}
                        </span>
                      </label>
                      <button
                        onClick={() => handleDeleteTodo(todo.id)}
                        className="text-red-400 text-xs font-medium hover:text-red-600 px-2"
                      >
                        삭제
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex flex-col bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl shrink-0">
            <div className="flex justify-between items-center mb-3">
              <h3
                className={`font-bold text-md ${
                  isDarkMode ? 'text-slate-200' : 'text-slate-700'
                }`}
              >
                새 일정 빠른 추가
              </h3>
              <div className="flex gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setQuickColor(c.hex)}
                    className={`w-4 h-4 rounded-full transition-transform hover:scale-110 ${
                      quickColor === c.hex
                        ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-900 scale-110'
                        : ''
                    }`}
                    style={{ backgroundColor: c.hex }}
                    title={c.name}
                  />
                ))}
              </div>
            </div>

            <form
              onSubmit={handleQuickAddEvent}
              className="flex flex-col gap-3"
            >
              <input
                type="text"
                required
                placeholder="일정 이름 (예: 실습)"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl text-sm border-transparent focus:ring-2 focus:ring-blue-500/50 transition-all ${
                  isDarkMode
                    ? 'bg-slate-800 text-white placeholder-slate-500'
                    : 'bg-white text-slate-800'
                }`}
              />
              <div className="flex gap-2">
                <input
                  type="time"
                  value={quickStartTime}
                  onChange={handleStartTimeChange}
                  className={`flex-1 px-3 py-2 rounded-xl text-sm border-transparent focus:ring-2 focus:ring-blue-500/50 ${
                    isDarkMode
                      ? 'bg-slate-800 text-white dark:[color-scheme:dark]'
                      : 'bg-white'
                  }`}
                />
                <input
                  type="time"
                  value={quickEndTime}
                  onChange={(e) => setQuickEndTime(e.target.value)}
                  className={`flex-1 px-3 py-2 rounded-xl text-sm border-transparent focus:ring-2 focus:ring-blue-500/50 ${
                    isDarkMode
                      ? 'bg-slate-800 text-white dark:[color-scheme:dark]'
                      : 'bg-white'
                  }`}
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 shadow-md shadow-blue-600/30"
                >
                  등록
                </button>
              </div>
            </form>
          </div>

          <div className="flex flex-col h-[140px] shrink-0">
            <h3
              className={`font-bold text-md mb-2 ${
                isDarkMode ? 'text-slate-200' : 'text-slate-700'
              }`}
            >
              오늘의 메모
            </h3>
            <textarea
              value={currentMemo}
              onChange={(e) =>
                setMemos({ ...memos, [dateKey]: e.target.value })
              }
              placeholder="가벼운 메모나 다짐을 남겨보세요."
              className={`flex-1 w-full p-4 rounded-2xl text-sm resize-none border-transparent focus:ring-2 focus:ring-blue-500/50 transition-all leading-relaxed ${
                isDarkMode
                  ? 'bg-slate-900 text-white placeholder-slate-600'
                  : 'bg-slate-50 text-slate-700'
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
