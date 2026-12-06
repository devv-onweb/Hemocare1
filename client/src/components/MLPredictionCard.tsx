import React from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import ConfidenceBadge from './ConfidenceBadge.js';

interface MLPredictionCardProps {
  prediction: 'eligible' | 'not_eligible';
  confidence: number | null;
  disclaimer: string;
  loading?: boolean;
  error?: string | null;
}

export const MLPredictionCard: React.FC<MLPredictionCardProps> = ({
  prediction,
  confidence,
  disclaimer,
  loading = false,
  error = null,
}) => {
  const pct = confidence !== null && !Number.isNaN(confidence)
    ? Math.max(0, Math.min(100, Math.round(confidence * 100)))
    : 0;

  let barColorClass = 'bg-ink-400';
  if (confidence !== null && !Number.isNaN(confidence)) {
    if (confidence >= 0.8) {
      barColorClass = 'bg-green-500';
    } else if (confidence >= 0.4) {
      barColorClass = 'bg-amber-500';
    }
  }

  return (
    <div className="calm-card p-4 sm:p-5 border border-sky-100 space-y-3">
      <div>
        <h3 className="text-sm font-heading font-semibold text-ink-900">
          🤖 ML Model Assessment
        </h3>
        <p className="text-xs text-ink-600 mt-0.5">
          Powered by RandomForest trained on 10,000 donor records.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-2 text-xs text-river-700 font-medium">
          <Loader2 className="w-4 h-4 animate-spin text-sky-500" />
          <span>Analyzing…</span>
        </div>
      ) : error ? (
        <div className="p-3 rounded-btn bg-rose-50 border border-rose-200 text-danger text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`text-base sm:text-lg font-heading font-bold ${
                prediction === 'eligible' ? 'text-green-700' : 'text-amber-700'
              }`}
            >
              {prediction === 'eligible' ? 'Eligible to donate' : 'Not eligible right now'}
            </span>
            <ConfidenceBadge confidence={confidence} />
          </div>

          <div className="w-full h-1.5 bg-mist-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <p className="text-[11px] text-ink-500 leading-relaxed">{disclaimer}</p>
        </div>
      )}
    </div>
  );
};

export default MLPredictionCard;
