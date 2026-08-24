import React, { useState } from 'react';
import { Sparkles, TrendingUp, AlertTriangle, Building2, RefreshCw, CheckCircle2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import { api } from '../../services/api';

interface AiInsightsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AiInsightsModal: React.FC<AiInsightsModalProps> = ({ isOpen, onClose }) => {
  const [insightType, setInsightType] = useState<'inventory_forecast' | 'expiry_risk' | 'business_summary'>('inventory_forecast');
  const [isLoading, setIsLoading] = useState(false);
  const [insightText, setInsightText] = useState<string | null>(null);
  const [source, setSource] = useState<string>('');

  const fetchInsights = async (type = insightType) => {
    setIsLoading(true);
    setInsightText(null);
    const res = await api.getAiInsights(type);
    setIsLoading(false);

    if (res.success && res.data) {
      setInsightText(res.data.insight);
      setSource(res.data.source || 'GEMINI_AI');
    } else {
      setInsightText('Unable to generate automated analysis at this time. Please try again.');
    }
  };

  const handleTabChange = (type: 'inventory_forecast' | 'expiry_risk' | 'business_summary') => {
    setInsightType(type);
    fetchInsights(type);
  };

  React.useEffect(() => {
    if (isOpen && !insightText) {
      fetchInsights('inventory_forecast');
    }
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Pharmacy AI Operations & Logistics Advisor" maxWidth="2xl">
      <div className="space-y-5">
        {/* Advisor Category Tabs */}
        <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => handleTabChange('inventory_forecast')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg transition-all ${
              insightType === 'inventory_forecast' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5 text-teal-600" />
            <span>Procurement & Stock</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('expiry_risk')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg transition-all ${
              insightType === 'expiry_risk' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>FEFO Expiry Risk</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('business_summary')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg transition-all ${
              insightType === 'business_summary' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Financial Executive</span>
          </button>
        </div>

        {/* AI Output Card */}
        <div className="bg-slate-50/80 rounded-xl border border-slate-200 p-5 min-h-[220px]">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 text-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-600" />
              <span className="font-semibold text-slate-800">Operational Assessment</span>
            </div>
            <div className="flex items-center gap-3">
              {source && (
                <span className="text-[11px] text-slate-400 font-mono">
                  Engine: {source === 'GEMINI_AI_SERVER' ? 'Gemini 2.5 Flash' : 'Rule Heuristic'}
                </span>
              )}
              <button
                type="button"
                onClick={() => fetchInsights()}
                disabled={isLoading}
                className="p-1 text-slate-500 hover:text-teal-700 hover:bg-slate-200/60 rounded-md transition-colors"
                title="Refresh Insight"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 space-y-3">
              <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-medium">Analyzing real-time pharmacy transactions & stock metrics...</p>
            </div>
          ) : (
            <div className="prose prose-sm prose-slate max-w-none text-xs leading-relaxed space-y-2 text-slate-700 whitespace-pre-line">
              {insightText}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
