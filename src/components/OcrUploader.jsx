import React, { useState } from 'react';
import Tesseract from 'tesseract.js';

export default function OcrUploader({ onAddEvent, isDarkMode }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [ocrText, setOcrText] = useState('');

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsProcessing(true);
    Tesseract.recognize(file, 'kor+eng', {
      logger: (m) => console.log(m),
    }).then(({ data: { text } }) => {
      setOcrText(text);
      setIsProcessing(false);
      setShowModal(true);
    });
  };

  const handleSave = () => {
    onAddEvent({
      id: Date.now(),
      title: ocrText,
      start: new Date(),
      end: new Date(new Date().getTime() + 60 * 60 * 1000),
    });
    setShowModal(false);
  };

  return (
    <>
      <label
        className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer flex items-center gap-2 border ${
          isDarkMode
            ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700'
            : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-sm'
        }`}
      >
        <span>📷</span>
        <span>{isProcessing ? '인식 중...' : '이미지 인식'}</span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageUpload}
        />
      </label>

      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm z-50 p-4">
          <div
            className={`p-6 rounded-2xl shadow-2xl w-full max-w-md ${
              isDarkMode
                ? 'bg-slate-800 border border-slate-700 text-slate-100'
                : 'bg-white text-slate-800'
            }`}
          >
            <h3 className="font-bold text-lg mb-3">인식된 일정 수정</h3>
            <textarea
              className={`w-full p-3 rounded-xl border text-sm leading-relaxed mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
              rows={4}
              value={ocrText}
              onChange={(e) => setOcrText(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowModal(false)}
                className={`px-4 py-2 rounded-xl text-sm font-medium ${
                  isDarkMode
                    ? 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                취소
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-blue-600/30"
              >
                캘린더에 추가
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
