import { AlertTriangle, CheckCircle, XCircle, HelpCircle, ChevronRight } from 'lucide-react';

function Stat({ value, label, tone }) {
    const tones = {
        indigo: 'bg-indigo-500/10 border-indigo-400/20 text-indigo-200',
        amber: 'bg-amber-500/10 border-amber-400/20 text-amber-200',
        emerald: 'bg-emerald-500/10 border-emerald-400/20 text-emerald-200',
        violet: 'bg-violet-500/10 border-violet-400/20 text-violet-200',
    };
    return (
        <div className={`text-center p-2 rounded-xl border ${tones[tone]}`}>
            <div className="font-bold text-white">{value}</div>
            <div className="text-xs opacity-80">{label}</div>
        </div>
    );
}

export default function ResultsPanel({ results, isAnalyzing, onExplain }) {
    if (isAnalyzing) {
        return (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-6">
                <div className="relative">
                    <div className="w-20 h-20 border-4 border-white/10 border-t-indigo-500 rounded-full animate-spin" />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-12 h-12 bg-white/5 rounded-full backdrop-blur-sm animate-pulse" />
                    </div>
                </div>
                <div>
                    <h3 className="text-xl font-bold text-white mb-2">Analyzing Food...</h3>
                    <p className="text-indigo-200/70 text-sm font-medium">Identifying ingredients and checking your profile.</p>
                </div>
            </div>
        );
    }

    if (results?.error) {
        return (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-6">
                <div className="w-20 h-20 bg-rose-500/10 rounded-full flex items-center justify-center ring-1 ring-rose-400/30 backdrop-blur-sm">
                    <XCircle className="w-10 h-10 text-rose-300" />
                </div>
                <div>
                    <h3 className="text-xl font-bold text-white mb-2">Analysis Failed</h3>
                    <p className="text-gray-200 text-sm font-medium max-w-xs mx-auto leading-relaxed">{results.error}</p>
                </div>
            </div>
        );
    }

    if (!results || !results.items || results.items.length === 0) {
        return (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-6">
                <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center ring-1 ring-white/10 backdrop-blur-sm">
                    <AlertTriangle className="w-10 h-10 text-gray-400" />
                </div>
                <div>
                    <h3 className="text-xl font-bold text-white mb-2">No Analysis Yet</h3>
                    <p className="text-gray-200 text-sm font-medium max-w-xs mx-auto leading-relaxed drop-shadow-sm">
                        Take a photo of a food label or fresh produce to see the results here.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-20">
            <div className="flex items-center justify-between sticky top-0 bg-transparent z-10 backdrop-blur-sm py-2">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">Analysis Results</h2>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-white/10 text-white border border-white/10">
                    {results.items.length} {results.items.length === 1 ? 'ITEM' : 'ITEMS'}
                </span>
            </div>

            <div className="space-y-4">
                {results.items.map((item, index) => (
                    <div
                        key={index}
                        className="bg-white/5 rounded-2xl border border-white/10 overflow-hidden hover:bg-white/10 transition-all duration-300 group"
                    >
                        {/* Header / Decision */}
                        <div className={`px-5 py-4 flex items-center justify-between border-b border-white/5 ${item.decision === 'EAT' ? 'bg-emerald-500/10' :
                            item.decision === 'AVOID' ? 'bg-rose-500/10' : 'bg-gray-500/10'
                            }`}>
                            <h3 className="font-bold text-white text-lg flex items-center gap-2">{item.name}</h3>
                            <span className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide flex items-center gap-2 shadow-lg ${item.decision === 'EAT' ? 'bg-emerald-500 text-white' :
                                item.decision === 'AVOID' ? 'bg-rose-500 text-white' : 'bg-gray-500 text-white'
                                }`}>
                                {item.decision === 'EAT' && <CheckCircle className="w-3 h-3" />}
                                {item.decision === 'AVOID' && <XCircle className="w-3 h-3" />}
                                {item.decision}
                            </span>
                        </div>

                        <div className="p-5 space-y-5">
                            {/* Detection confidence (fresh produce) */}
                            {item.type === 'fresh' && typeof item.confidence === 'number' && item.confidence > 0 && (
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-gray-300">Detection Confidence</span>
                                    <span className={`font-bold ${item.confidence > 80 ? 'text-emerald-300' : item.confidence > 60 ? 'text-amber-300' : 'text-rose-300'}`}>
                                        {item.confidence.toFixed(1)}%
                                    </span>
                                </div>
                            )}

                            {/* Warnings */}
                            {item.warnings && item.warnings.length > 0 && (
                                <div className="p-4 bg-rose-500/10 rounded-xl space-y-2 border border-rose-500/20">
                                    <div className="text-xs font-bold text-rose-300 uppercase tracking-wide flex items-center gap-2">
                                        <AlertTriangle className="w-4 h-4" /> {item.type === 'fresh' ? 'Recommendation' : 'Risk Factors'}
                                    </div>
                                    <ul className="list-disc list-inside text-sm text-rose-200 space-y-1 font-medium pl-1">
                                        {item.warnings.map((warn, i) => <li key={i}>{warn}</li>)}
                                    </ul>
                                </div>
                            )}

                            {/* Why it's fine (EAT decisions) */}
                            {item.decision === 'EAT' && item.recommendation?.reasoning && (
                                <div className="p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-sm text-emerald-100">
                                    {item.recommendation.reasoning}
                                </div>
                            )}

                            {/* Nutrition */}
                            {item.nutrition && (
                                <div className="space-y-3">
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                                        {item.type === 'fresh' ? 'Nutrition (per 100g)' : 'Nutrition Info'}
                                    </p>
                                    <div className="grid grid-cols-3 gap-3 text-sm">
                                        <Stat value={item.nutrition.calories} label="Calories" tone="indigo" />
                                        <Stat value={`${item.nutrition.sugar}g`} label="Sugar" tone="amber" />
                                        {item.type === 'fresh'
                                            ? <Stat value={`${item.nutrition.fiber}g`} label="Fiber" tone="emerald" />
                                            : <Stat value={`${item.nutrition.protein}g`} label="Protein" tone="violet" />}
                                    </div>
                                </div>
                            )}

                            {/* Ingredients / key nutrients */}
                            {(() => {
                                const chips = item.type === 'fresh' ? item.nutrition?.nutrients : item.ingredients;
                                if (!chips || chips.length === 0) return null;
                                return (
                                    <div>
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                                            {item.type === 'fresh' ? 'Key Nutrients' : 'Ingredients Detected'}
                                        </p>
                                        <div className="flex flex-wrap gap-2">
                                            {chips.map((chip, i) => (
                                                <span key={i} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-sm text-gray-200 group-hover:bg-white/10 transition-colors">
                                                    {chip}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Serving suggestion (fresh produce) */}
                            {item.type === 'fresh' && item.recommendation?.serving && (
                                <div className="p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                                    <div className="text-xs font-bold text-emerald-300 uppercase tracking-wide mb-1">Serving Suggestion</div>
                                    <p className="text-sm text-emerald-100">{item.recommendation.serving}</p>
                                    {item.recommendation.timing && (
                                        <p className="text-xs text-emerald-200/80 mt-1">Best time: {item.recommendation.timing}</p>
                                    )}
                                </div>
                            )}

                            {/* Actions */}
                            <div className="pt-3 border-t border-white/5 flex justify-end">
                                <button
                                    onClick={() => onExplain(item)}
                                    className="flex items-center gap-2 text-sm font-bold text-indigo-300 hover:text-white px-4 py-2 rounded-xl hover:bg-indigo-600 transition-all duration-300"
                                >
                                    <HelpCircle className="w-4 h-4" />
                                    Explain Decision
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
