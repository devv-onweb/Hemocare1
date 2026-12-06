import React from 'react';

interface ConfidenceBadgeProps {
  confidence: number | null;
  size?: 'sm' | 'md';
}

export const ConfidenceBadge: React.FC<ConfidenceBadgeProps> = ({
  confidence,
  size = 'md',
}) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  if (confidence === null || Number.isNaN(confidence)) {
    return (
      <span
        className={`inline-flex items-center rounded-full font-semibold bg-mist-100 text-ink-600 border border-mist-200 ${sizeClasses}`}
      >
        —
      </span>
    );
  }

  let toneClasses = 'bg-mist-100 text-ink-600 border border-mist-200';
  if (confidence >= 0.8) {
    toneClasses = 'bg-green-100 text-green-700 border border-green-200';
  } else if (confidence >= 0.4) {
    toneClasses = 'bg-amber-100 text-amber-700 border border-amber-200';
  }

  return (
    <span className={`inline-flex items-center rounded-full font-semibold ${toneClasses} ${sizeClasses}`}>
      {Math.round(confidence * 100)}% confidence
    </span>
  );
};

export default ConfidenceBadge;
