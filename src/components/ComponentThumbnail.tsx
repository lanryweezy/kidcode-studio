import React, { useId } from 'react';

interface ComponentThumbnailProps {
  type: string;
}

const ComponentThumbnail: React.FC<ComponentThumbnailProps> = ({ type }) => {
  const gradId = useId();
  const upper = (type || '').toUpperCase();
  const isMC =
    upper.includes('ARDUINO') ||
    upper.includes('ESP') ||
    upper.includes('RASPBERRY') ||
    upper.includes('MICROBIT') ||
    upper.includes('NODE') ||
    upper.includes('PICO');
  const isRgbLed = upper === 'RGB_LED' || upper.includes('NEOPIXEL');
  const isLed = !isRgbLed && upper.startsWith('LED');
  const isButton = upper.includes('BUTTON') || upper.includes('SWITCH') || upper.includes('KEYPAD');
  const isDisplay = upper.includes('LCD') || upper.includes('OLED') || upper.includes('MATRIX') || upper.includes('SEGMENT');
  const isMotor = upper.includes('MOTOR') || upper.includes('SERVO') || upper.includes('FAN') || upper.includes('STEPPER');
  const isAudio = upper.includes('BUZZER') || upper.includes('SPEAKER') || upper.includes('MIC');
  const isSensor =
    upper.includes('SENSOR') ||
    upper.includes('TEMP') ||
    upper.includes('DHT') ||
    upper.includes('ULTRASONIC') ||
    upper.includes('PIR') ||
    upper.includes('LDR') ||
    upper.includes('POT') ||
    upper.includes('IR') ||
    upper.includes('GAS') ||
    upper.includes('FLAME');

  return (
    <div className="w-11 h-11 bg-slate-100 rounded-lg flex items-center justify-center overflow-hidden border border-slate-200 shadow-inner shrink-0">
      <svg width="36" height="36" viewBox="0 0 40 40" className="drop-shadow-sm">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
        </defs>

        {isLed && (
          <g transform="translate(10, 5) scale(1.15)">
            <line x1="6" y1="15" x2="6" y2="23" stroke="#94a3b8" strokeWidth="1.6" />
            <line x1="10" y1="15" x2="10" y2="23" stroke="#94a3b8" strokeWidth="1.6" />
            <circle
              cx="8"
              cy="10"
              r="6"
              fill={
                upper.includes('RED')
                  ? '#ef4444'
                  : upper.includes('BLUE')
                    ? '#3b82f6'
                    : upper.includes('YELLOW')
                      ? '#eab308'
                      : '#22c55e'
              }
            />
            <circle cx="6" cy="8" r="2" fill="#ffffff" opacity="0.4" />
          </g>
        )}

        {isRgbLed && (
          <g transform="translate(8, 5)">
            <line x1="7" y1="17" x2="7" y2="26" stroke="#94a3b8" strokeWidth="1.5" />
            <line x1="12" y1="17" x2="12" y2="28" stroke="#94a3b8" strokeWidth="1.5" />
            <line x1="17" y1="17" x2="17" y2="26" stroke="#94a3b8" strokeWidth="1.5" />
            <circle cx="12" cy="11" r="7" fill="#f8fafc" stroke="#475569" strokeWidth="1.5" />
            <circle cx="10" cy="10" r="2.2" fill="#ef4444" />
            <circle cx="14" cy="10" r="2.2" fill="#22c55e" />
            <circle cx="12" cy="13.5" r="2.2" fill="#3b82f6" />
          </g>
        )}

        {isButton && (
          <g transform="translate(9, 9)">
            <rect x="0" y="0" width="22" height="22" rx="3" fill="#1e293b" />
            <circle cx="11" cy="11" r="7" fill="#334155" />
            <circle cx="11" cy="11" r="4.5" fill="#ef4444" />
          </g>
        )}

        {isMC && (
          <g transform="translate(5, 5)">
            <rect x="0" y="0" width="30" height="30" rx="3" fill={upper.includes('RASPBERRY') ? '#15803d' : '#0284c7'} />
            <rect x="9" y="9" width="12" height="12" rx="1.5" fill="#1e293b" />
            <rect x="2" y="2" width="26" height="3.5" fill="#334155" />
            <rect x="2" y="24.5" width="26" height="3.5" fill="#334155" />
            <circle cx="5" cy="15" r="1.5" fill="#fbbf24" />
          </g>
        )}

        {isDisplay && (
          <g transform="translate(4, 9)">
            <rect x="0" y="0" width="32" height="22" rx="2.5" fill="#1e3a8a" />
            <rect x="3" y="3" width="26" height="14" rx="1.5" fill={upper.includes('OLED') ? '#0f172a' : '#10b981'} />
            <rect x="6" y="7" width="14" height="2" rx="1" fill="#ecfdf5" opacity="0.85" />
            <rect x="6" y="11" width="10" height="2" rx="1" fill="#ecfdf5" opacity="0.65" />
          </g>
        )}

        {isMotor && (
          <g transform="translate(7, 7)">
            <rect x="4" y="6" width="18" height="16" rx="3" fill="#f97316" stroke="#9a3412" strokeWidth="1.5" />
            <circle cx="13" cy="14" r="5" fill={`url(#${gradId})`} stroke="#475569" strokeWidth="1.2" />
            <rect x="11" y="1" width="4" height="6" rx="1" fill="#475569" />
          </g>
        )}

        {isAudio && (
          <g transform="translate(8, 8)">
            <circle cx="12" cy="12" r="10" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="4" fill="#64748b" />
            <circle cx="12" cy="12" r="1.5" fill="#0f172a" />
          </g>
        )}

        {isSensor && !isButton && !isDisplay && !isMotor && !isAudio && !isMC && !isLed && !isRgbLed && (
          <g transform="translate(6, 8)">
            <rect x="0" y="2" width="28" height="20" rx="3" fill="#0d9488" />
            <circle cx="9" cy="12" r="4.5" fill={`url(#${gradId})`} stroke="#134e4a" strokeWidth="1.2" />
            <circle cx="19" cy="12" r="4.5" fill={`url(#${gradId})`} stroke="#134e4a" strokeWidth="1.2" />
          </g>
        )}

        {!isLed && !isRgbLed && !isButton && !isMC && !isDisplay && !isMotor && !isAudio && !isSensor && (
          <g transform="translate(8, 8)">
            <rect x="0" y="0" width="24" height="24" rx="4" fill="#334155" />
            <rect x="4" y="4" width="16" height="5" rx="1" fill={`url(#${gradId})`} />
            <circle cx="8" cy="16" r="2.2" fill="#fbbf24" />
            <circle cx="16" cy="16" r="2.2" fill="#38bdf8" />
          </g>
        )}
      </svg>
    </div>
  );
};

export default ComponentThumbnail;
