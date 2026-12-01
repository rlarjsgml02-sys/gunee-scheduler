import React, { useState } from 'react';
import moment from 'moment';

export default function GroupSchedule({ myEvents, isDarkMode }) {
  const [members, setMembers] = useState([
    { id: 1, name: '참여자 1', text: '가능: 13-18시\n불가능: 12/20 전체' },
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

  // 한 사람의 텍스트를 분석해 특정 날짜/시간에 참석 가능한지(true/false) 반환
  const checkMemberAvailability = (memberText, dateObj, hour) => {
    const lines = memberText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    // 입력한 내용이 아예 없으면 제한 없이 참석 가능으로 간주
    if (lines.length === 0) return true;

    const month = dateObj.month() + 1;
    const date = dateObj.date();
    const dayOfWeekStr = ['일', '월', '화', '수', '목', '금', '토'][dateObj.day()];

    // 이 사람이 '가능' 위주로 적었는지 파악
    const hasPositiveRule = lines.some(
      (l) => l.includes('가능') && !l.includes('불가능') && !l.includes('불가')
    );

    // '가능' 조건이 하나라도 있으면 기본은 불가능(false), 아니면 기본은 가능(true)
    let isAvailable = hasPositiveRule ? false : true;

    lines.forEach((line) => {
      const isUnavailLine = line.includes('불가능') || line.includes('불가');
      const isAvailLine = line.includes('가능') && !isUnavailLine;

      // 1. 날짜 조건 매칭 (예: 12/15, 15일, 월요일, 혹은 날짜 언급 없음)
      let dateMatches = false;
      const monthDateMatch = line.match(/(\d{1,2})\s*[\/.-]\s*(\d{1,2})/);
      const dateOnlyMatch = line.match(/(\d{1,2})\s*일/);
      const hasDayOfWeek = ['월', '화', '수', '목', '금', '토', '일'].some((d) =>
        line.replace(/\d+\s*일/g, '').includes(d)
      );

      if (monthDateMatch) {
        if (
          parseInt(monthDateMatch[1], 10) === month &&
          parseInt(monthDateMatch[2], 10) === date
        ) {
          dateMatches = true;
        }
      } else if (dateOnlyMatch) {
        if (parseInt(dateOnlyMatch[1], 10) === date) {
          dateMatches = true;
        }
      } else if (hasDayOfWeek) {
        if (line.replace(/\d+\s*일/g, '').includes(dayOfWeekStr)) {
          dateMatches = true;
        }
      } else {
        // 날짜나 요일이 아예 안 적혀 있으면 매일 적용 (예: "15시 이후 가능")
        dateMatches = true;
      }

      if (!dateMatches) return;

      // 2. 시간 조건 매칭
      let timeMatches = false;

      if (line.includes('전체') || line.includes('종일') || line.includes('하루종일')) {
        timeMatches = true;
      }

      const afterMatch = line.match(/(\d{1,2})\s*시?\s*이후/);
      if (afterMatch && hour >= parseInt(afterMatch[1], 10)) {
        timeMatches = true;
      }

      const beforeMatch = line.match(/(\d{1,2})\s*시?\s*이전/);
      if (beforeMatch && hour < parseInt(beforeMatch[1], 10)) {
        timeMatches = true;
      }

      const rangeMatch = line.match(/(\d{1,2})\s*시?\s*[-~]\s*(\d{1,2})\s*시?/);
      if (rangeMatch) {
        const startH = parseInt(rangeMatch[1], 10);
        const endH = parseInt(rangeMatch[2], 10);
        if (hour >= startH && hour < endH) {
          timeMatches = true;
        }
      }

      // 날짜만 적고 시간은 안 적은 경우 (예: "12/18 불가능", "금 가능") -> 하루 전체로 처리
      if (
        !timeMatches &&
        !afterMatch &&
        !beforeMatch &&
        !rangeMatch &&
        !line.includes('전체')
      ) {
        timeMatches = true;
      }

      // 3. 조건 충족 시 가능/불가능 상태 덮어쓰기
      if (timeMatches) {
        if (isUnavailLine) {
          isAvailable = false;
        } else if (isAvailLine) {
          isAvailable = true;
        } else {
          // '가능/불가능' 단어가 아예 없으면 기본적으로 '불가능(일정 있음)'으로 간주
          isAvailable = false;
        }
      }
    });

    return isAvailable;
  };

  const calculateGroupSchedule = () => {
    const startOfMonth = currentMonth.clone().startOf('month');
    const daysInMonth = currentMonth.daysInMonth();
    const totalPeople = members.length + 1;
    const monthData = {};

    for (let d = 1; d <= daysInMonth; d++) {
      const targetDate = startOfMonth.clone().date(d);
      const dateKey = targetDate.format('YYYY-MM-DD');
      const hourlySlots = [];

      for (let hour = 9; hour < 22; hour++) {
        // 내 캘린더 일정 확인
        const isMeBusy = myEvents.some((ev) => {
          const evStart = moment(ev.start);
          const evEnd = moment(ev.end);
          return (
            evStart.format('YYYY-MM-DD') === dateKey &&
            hour >= evStart.hour() &&
            hour < evEnd.hour()
          );
        });

        let unavailableCount = isMeBusy ? 1 : 0;

        // 멤버별 가능 여부 확인
        members.forEach((m) => {
          const canAttend = checkMemberAvailability(m.text, targetDate, hour);
          if (!canAttend) {
            unavailableCount += 1;
          }
        });

        if (unavailableCount < totalPeople) {
          hourlySlots.push({
            hour,
            timeStr: `${hour}:00~${hour + 1}:00`,
            unavail: unavailableCount,
            total: totalPeople,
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
      {/* 입력 영역 카드 */}
      <div className={`p-6 rounded-2xl shadow-sm border ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className={`text-2xl font-extrabold mb-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>그룹 멤버 일정 입력 (최대 8명)</h2>
            <p className={`text-sm ${isDarkMode ? 'text-slate-300' : 'text-slate-500'}`}>
              한 칸 안에 '가능: 12/15 13-18시', '불가능: 화 15시 이후'처럼 동시에 적으시면 자동 분석됩니다.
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
              <textarea value={m.text} onChange={(e) => updateMember(m.id, 'text', e.target.value)} placeholder={`예시:\n가능: 월 13-17시\n불가능: 12/20 전체\n18시 이후 가능`}
                className={`w-full h-32 p-3 rounded-lg text-sm leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/50 ${isDarkMode ? 'bg-slate-800 text-slate-100 placeholder-slate-500' : 'bg-white text-slate-600 placeholder-slate-400'}`} />
            </div>
          ))}
        </div>

        <button onClick={calculateGroupSchedule} className="w-full mt-6 bg-blue-600 text-white py-3.5 rounded-xl font-bold text-lg hover:bg-blue-700 hover:-translate-y-0.5 transition-all shadow-lg shadow-blue-600/30">
          월간 그룹 가능 시간 계산하기
        </button>
      </div>

      {/* 결과 영역 카드 */}
      <div className={`p-6 rounded-2xl shadow-sm border ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
        <div className="flex justify-between items-center mb-6">
          <h2 className={`text-2xl font-extrabold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            {currentMonth.format('YYYY년 MM월')} 조율 결과 <span className={`text-base font-normal ml-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-400'}`}>(내 캘린더 자동 포함)</span>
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
                      let bgColor = isDarkMode ? 'bg-green-500/20 text-green-300 border-green-500/30' : 'bg-green-100 text-green-800 border-green-200';
                      if (slot.unavail === 1) bgColor = isDarkMode ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' : 'bg-yellow-100 text-yellow-800 border-yellow-200';
                      if (slot.unavail >= 2) bgColor = isDarkMode ? 'bg-red-500/20 text-red-300 border-red-500/30' : 'bg-red-100 text-red-800 border-red-200';

                      return (
                        <div key={sIdx} className={`p-1.5 rounded-md border text-[10px] flex justify-between items-center ${bgColor}`}>
                          <span className="font-semibold tracking-tighter">{slot.timeStr}</span>
                          <span className="font-bold opacity-90">{slot.unavail === 0 ? '전원' : `${slot.unavail}명 불가`}</span>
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
