import React, { useState } from 'react';
import moment from 'moment';

export default function GroupSchedule({ isDarkMode }) {
  const [members, setMembers] = useState([
    {
      id: 1,
      name: '참여자 1',
      text: '월: 18시 이후\n화: 17시 이후\n수: 18시 이후\n목: 17시 이후\n금: 13-17시 가능\n\n12/18 불가능\n12/23 13-17 가능',
    },
    { id: 2, name: '참여자 2', text: '15시 이후 가능\n12/18 불가능' },
  ]);

  const [currentMonth, setCurrentMonth] = useState(moment());
  const [resultCalendar, setResultCalendar] = useState({});

  const addMember = () => {
    if (members.length >= 8) {
      alert('최대 8명까지만 추가할 수 있습니다.');
      return;
    }
    setMembers([...members, { id: Date.now(), name: `참여자 ${members.length + 1}`, text: '' }]);
  };

  const removeMember = (id) => {
    if (members.length <= 1) {
      alert('최소 1명의 입력 칸은 필요합니다.');
      return;
    }
    setMembers(members.filter((m) => m.id !== id));
  };

  const updateMember = (id, field, value) => {
    setMembers(members.map((m) => (m.id === id ? { ...m, [field]: value } : m)));
  };

  const matchTimeInLine = (line, hour) => {
    if (line.includes('전체') || line.includes('종일') || line.includes('하루종일')) {
      return true;
    }

    const afterMatch = line.match(/(\d{1,2})\s*시?\s*이후/);
    if (afterMatch && hour >= parseInt(afterMatch[1], 10)) {
      return true;
    }

    const beforeMatch = line.match(/(\d{1,2})\s*시?\s*이전/);
    if (beforeMatch && hour < parseInt(beforeMatch[1], 10)) {
      return true;
    }

    const rangeMatch = line.match(/(\d{1,2})\s*시?\s*[-~]\s*(\d{1,2})\s*시?/);
    if (rangeMatch) {
      const startH = parseInt(rangeMatch[1], 10);
      const endH = parseInt(rangeMatch[2], 10);
      if (hour >= startH && hour < endH) {
        return true;
      }
    }

    return false;
  };

  // 날짜 자체를 false로 잠그지 않고, 해당 날짜/시간에 참여자가 참석 가능한지(true/false)만 반환
  const checkMemberAvailability = (memberText, dateObj, hour) => {
    const lines = memberText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) return true;

    const month = dateObj.month() + 1;
    const date = dateObj.date();
    const dayOfWeekStr = ['일', '월', '화', '수', '목', '금', '토'][dateObj.day()];

    const hasAvailRule = lines.some((l) => {
      const isUnavail = l.includes('불가능') || l.includes('불가');
      return (
        !isUnavail &&
        (l.includes('가능') ||
          matchTimeInLine(l, hour) ||
          /(\d{1,2})\s*시?\s*(이후|이전)|(\d{1,2})\s*시?\s*[-~]\s*(\d{1,2})\s*시?/.test(l))
      );
    });

    let isAvailable = hasAvailRule ? false : true;
    let specificDateOverride = null;

    lines.forEach((line) => {
      const isUnavailLine = line.includes('불가능') || line.includes('불가');
      const monthDateMatch = line.match(/(\d{1,2})\s*[\/.-]\s*(\d{1,2})/);
      const dateOnlyMatch = !monthDateMatch ? line.match(/(\d{1,2})\s*일/) : null;
      const hasExplicitTime =
        line.includes('전체') ||
        line.includes('종일') ||
        line.includes('하루종일') ||
        /(\d{1,2})\s*시?\s*(이후|이전)/.test(line) ||
        /(\d{1,2})\s*시?\s*[-~]\s*(\d{1,2})\s*시?/.test(line);

      // 1. 특정 날짜(MM/DD 또는 D일)가 적힌 줄 처리
      if (monthDateMatch || dateOnlyMatch) {
        const targetMonth = monthDateMatch ? parseInt(monthDateMatch[1], 10) : month;
        const targetDate = monthDateMatch
          ? parseInt(monthDateMatch[2], 10)
          : parseInt(dateOnlyMatch[1], 10);

        if (targetMonth === month && targetDate === date) {
          if (isUnavailLine && (!hasExplicitTime || line.includes('전체'))) {
            specificDateOverride = false;
          } else if (hasExplicitTime) {
            const hitTime = matchTimeInLine(line, hour);
            if (isUnavailLine) {
              if (hitTime) specificDateOverride = false;
            } else {
              specificDateOverride = hitTime;
            }
          } else {
            specificDateOverride = !isUnavailLine;
          }
        }
        return;
      }

      // 2. 요일(월~일)이 적힌 줄 처리
      const lineWithoutDayNum = line.replace(/\d+\s*일/g, '');
      const hasDay = ['월', '화', '수', '목', '금', '토', '일'].some((d) =>
        lineWithoutDayNum.includes(d)
      );

      if (hasDay) {
        if (!lineWithoutDayNum.includes(dayOfWeekStr)) return;

        if (!hasExplicitTime) {
          if (isUnavailLine) isAvailable = false;
          else if (line.includes('가능')) isAvailable = true;
        } else {
          const hitTime = matchTimeInLine(line, hour);
          if (isUnavailLine) {
            if (hitTime) isAvailable = false;
          } else {
            if (hitTime) isAvailable = true;
          }
        }
        return;
      }

      // 3. 날짜/요일 없이 시간 조건만 적힌 줄 처리
      if (hasExplicitTime) {
        const hitTime = matchTimeInLine(line, hour);
        if (isUnavailLine) {
          if (hitTime) isAvailable = false;
        } else {
          if (hitTime) isAvailable = true;
        }
      }
    });

    if (specificDateOverride !== null) return specificDateOverride;
    return isAvailable;
  };

  const calculateGroupSchedule = () => {
    const startOfMonth = currentMonth.clone().startOf('month');
    const daysInMonth = currentMonth.daysInMonth();
    const totalPeople = Math.max(members.length, 1);
    const monthData = {};

    for (let d = 1; d <= daysInMonth; d++) {
      const targetDate = startOfMonth.clone().date(d);
      const dateKey = targetDate.format('YYYY-MM-DD');
      const hourlySlots = [];

      for (let hour = 9; hour < 22; hour++) {
        const availableNames = [];

        members.forEach((m, idx) => {
          const canAttend = checkMemberAvailability(m.text, targetDate, hour);
          if (canAttend) {
            availableNames.push(m.name.trim() || `참여자 ${idx + 1}`);
          }
        });

        const availableCount = availableNames.length;

        if (availableCount > 0) {
          hourlySlots.push({
            hour,
            timeStr: `${hour}:00~${hour + 1}:00`,
            avail: availableCount,
            total: totalPeople,
            names: availableNames,
          });
        }
      }
      monthData[dateKey] = hourlySlots;
    }
    setResultCalendar(monthData);
  };

  const startDay = currentMonth.clone().startOf('month').day();
  const daysInMonth = currentMonth.daysInMonth();
  const calendarCells = [];

  for (let i = 0; i < startDay; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarCells.push(currentMonth.clone().date(d));

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto px-2">
      <div className={`p-6 rounded-2xl shadow-sm border ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className={`text-2xl font-extrabold mb-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>그룹 멤버 일정 입력 (최대 8명)</h2>
            <p className={`text-sm ${isDarkMode ? 'text-slate-300' : 'text-slate-500'}`}>
              날짜를 막지 않고 참여자별 가능 인원(N/M명 가능)을 기준으로 최적의 날을 찾을 수 있습니다.
            </p>
          </div>
          <button onClick={addMember} className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-all shadow-md shadow-blue-600/30">
            + 멤버 추가 ({members.length}/8)
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {members.map((m) => (
            <div key={m.id} className={`border rounded-xl p-4 flex flex-col gap-3 transition-colors ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
              <div className="flex justify-between items-center">
                <input type="text" value={m.name} onChange={(e) => updateMember(m.id, 'name', e.target.value)}
                  className={`font-bold text-sm bg-transparent border-b border-transparent focus:border-blue-500 focus:outline-none w-2/3 pb-1 ${isDarkMode ? 'text-white' : 'text-slate-800'}`} />
                <button onClick={() => removeMember(m.id)} className="text-xs font-semibold text-red-400 hover:text-red-500">삭제</button>
              </div>
              <textarea value={m.text} onChange={(e) => updateMember(m.id, 'text', e.target.value)} placeholder={'예시:\n월: 18시 이후\n금: 13-17시 가능\n12/18 불가능\n12/23 13-17 가능'}
                className={`w-full h-36 p-3 rounded-lg text-sm leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/50 ${isDarkMode ? 'bg-slate-800 text-slate-100 placeholder-slate-500' : 'bg-white text-slate-600 placeholder-slate-400'}`} />
            </div>
          ))}
        </div>

        <button onClick={calculateGroupSchedule} className="w-full mt-6 bg-blue-600 text-white py-3.5 rounded-xl font-bold text-lg hover:bg-blue-700 hover:-translate-y-0.5 transition-all shadow-lg shadow-blue-600/30">
          월간 그룹 가능 시간 계산하기
        </button>
      </div>

      <div className={`p-6 rounded-2xl shadow-sm border ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
        <div className="flex justify-between items-center mb-6">
          <h2 className={`text-2xl font-extrabold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            {currentMonth.format('YYYY년 MM월')} 조율 결과 <span className={`text-base font-normal ml-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>(참여자 {members.length}명 기준)</span>
          </h2>
          <div className="flex gap-2">
            <button onClick={() => setCurrentMonth(currentMonth.clone().subtract(1, 'month'))} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${isDarkMode ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}>이전달</button>
            <button onClick={() => setCurrentMonth(currentMonth.clone().add(1, 'month'))} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${isDarkMode ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}`}>다음달</button>
          </div>
        </div>

        <div className={`grid grid-cols-7 gap-1 text-center font-bold py-3 rounded-t-xl text-sm ${isDarkMode ? 'bg-slate-900' : 'bg-slate-50'}`}>
          <span className="text-red-400">일</span>
          <span className={isDarkMode ? 'text-slate-300' : 'text-slate-700'}>월</span>
          <span className={isDarkMode ? 'text-slate-300' : 'text-slate-700'}>화</span>
          <span className={isDarkMode ? 'text-slate-300' : 'text-slate-700'}>수</span>
          <span className={isDarkMode ? 'text-slate-300' : 'text-slate-700'}>목</span>
          <span className={isDarkMode ? 'text-slate-300' : 'text-slate-700'}>금</span>
          <span className="text-blue-400">토</span>
        </div>

        <div className="grid grid-cols-7 gap-1 mt-1">
          {calendarCells.map((dateObj, idx) => {
            if (!dateObj) return <div key={idx} className={`h-36 rounded-lg ${isDarkMode ? 'bg-slate-900/40' : 'bg-slate-50/50'}`} />;

            const dateKey = dateObj.format('YYYY-MM-DD');
            const daySlots = resultCalendar[dateKey] || [];

            return (
              <div key={idx} className={`h-36 border rounded-lg p-2 flex flex-col overflow-hidden transition-colors ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                <span className={`text-xs font-bold mb-2 ${dateObj.day() === 0 ? 'text-red-400' : dateObj.day() === 6 ? 'text-blue-400' : (isDarkMode ? 'text-slate-300' : 'text-slate-600')}`}>
                  {dateObj.date()}일
                </span>

                <div className="flex-1 overflow-y-auto flex flex-col gap-1.5 pr-1">
                  {daySlots.length === 0 ? (
                    <span className={`text-[10px] text-center mt-4 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>가능 시간 없음</span>
                  ) : (
                    daySlots.map((slot, sIdx) => {
                      const ratio = slot.avail / slot.total;
                      const isAllAvailable = slot.avail === slot.total;

                      let bgColor = isDarkMode
                        ? 'bg-red-500/20 text-red-300 border-red-500/30'
                        : 'bg-red-100 text-red-800 border-red-200';

                      if (ratio >= 0.7) {
                        bgColor = isDarkMode
                          ? 'bg-blue-500/25 text-blue-200 border-blue-500/40'
                          : 'bg-blue-100 text-blue-900 border-blue-200';
                      } else if (ratio >= 0.4) {
                        bgColor = isDarkMode
                          ? 'bg-sky-500/20 text-sky-300 border-sky-500/30'
                          : 'bg-sky-100 text-sky-800 border-sky-200';
                      }

                      return (
                        <div
                          key={sIdx}
                          title={slot.names.join(', ')}
                          className={`p-1.5 rounded-md border text-[10px] flex justify-between items-center ${bgColor}`}
                        >
                          <span className="font-semibold tracking-tighter">{slot.timeStr}</span>
                          <span className="font-bold opacity-90">
                            {isAllAvailable ? '전원 가능' : `${slot.avail}/${slot.total}명 가능`}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
