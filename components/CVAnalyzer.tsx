'use client';

import { useState } from 'react';
import { Upload, FileText, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Job, AnalysisResult } from '@/types';

function ScoreCard({ title, data, icon }: { title: string, data: { score: number, comment: string }, icon: string }) {
    const getScoreColor = (score: number) => {
        if (score >= 8) return "text-emerald-400";
        if (score >= 5) return "text-yellow-400";
        return "text-red-400";
    };

    const getProgressColor = (score: number) => {
        if (score >= 8) return "bg-emerald-500";
        if (score >= 5) return "bg-yellow-500";
        return "bg-red-500";
    };

    return (
        <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-colors">
            <div className="flex justify-between items-center mb-3">
                <h4 className="font-semibold text-slate-300 flex items-center gap-2">
                    <span>{icon}</span> {title}
                </h4>
                <span className={cn("text-xl font-bold", getScoreColor(data.score))}>
                    {data.score}/10
                </span>
            </div>

            <div className="h-2 bg-slate-800 rounded-full overflow-hidden mb-3">
                <div
                    className={cn("h-full transition-all duration-1000 ease-out", getProgressColor(data.score))}
                    style={{ width: `${data.score * 10}%` }}
                />
            </div>

            <p className="text-sm text-slate-400 leading-relaxed">
                {data.comment}
            </p>
        </div>
    );
}

export default function CVAnalyzer({ job }: { job: Job }) {
    const [file, setFile] = useState<File | null>(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState<AnalysisResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setResult(null);
            setError(null);
        }
    };

    const analyzeCV = async () => {
        if (!file) return;

        setAnalyzing(true);
        setError(null);

        const formData = new FormData();
        formData.append('file', file);
        // Pass job criteria
        formData.append('jobTitle', job.title);
        formData.append('minEducation', job.criteria.minEducation);
        formData.append('experienceLevel', job.criteria.experienceLevel);
        formData.append('keySkills', job.criteria.keySkills);

        try {
            const response = await fetch('/api/analyze', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.details || errorData.error || 'Analysis failed');
            }

            const data = await response.json();
            setResult(data);
        } catch (err: any) {
            const errorMessage = err.message || 'An error occurred during analysis.';
            setError(errorMessage);
        } finally {
            setAnalyzing(false);
        }
    };

    return (
        <div className="space-y-8">
            {/* Upload Zone */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8">
                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex-1 w-full relative">
                        <input
                            type="file"
                            id="cv-upload"
                            className="hidden"
                            accept=".pdf"
                            onChange={handleFileChange}
                        />
                        <label
                            htmlFor="cv-upload"
                            className={cn(
                                "flex flex-col items-center justify-center border-2 border-dashed rounded-xl h-32 cursor-pointer transition-all",
                                file ? "border-emerald-500/50 bg-emerald-500/5" : "border-slate-700 hover:border-blue-500 hover:bg-slate-800"
                            )}
                        >
                            {file ? (
                                <>
                                    <FileText className="w-8 h-8 text-emerald-400 mb-2" />
                                    <span className="text-sm font-medium text-emerald-300">{file.name}</span>
                                </>
                            ) : (
                                <>
                                    <Upload className="w-8 h-8 text-slate-500 mb-2" />
                                    <span className="text-sm text-slate-400">Click to upload CV (PDF)</span>
                                </>
                            )}
                        </label>
                    </div>

                    <button
                        onClick={analyzeCV}
                        disabled={!file || analyzing}
                        className={cn(
                            "w-full md:w-auto px-8 py-4 rounded-xl font-semibold text-lg transition-all flex items-center justify-center gap-2 min-w-[200px]",
                            file && !analyzing
                                ? "bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20"
                                : "bg-slate-800 text-slate-600 cursor-not-allowed"
                        )}
                    >
                        {analyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Analyze Match'}
                    </button>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-center">
                    {error}
                </div>
            )}

            {/* Results */}
            {result && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-500">

                    {/* Top Score Card */}
                    <div className="grid md:grid-cols-3 gap-6">
                        <div className="md:col-span-1 bg-slate-900/50 border border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
                            <div className="absolute inset-0 bg-blue-500/5"></div>
                            <div className="relative flex items-center justify-center w-32 h-32">
                                <div className="absolute inset-0 rounded-full border-4 border-slate-700"></div>
                                <div
                                    className={cn("absolute inset-0 rounded-full border-4 border-t-transparent animate-spin-slow",
                                        result.totalScore >= 80 ? "border-emerald-500" : result.totalScore >= 50 ? "border-yellow-500" : "border-red-500"
                                    )}
                                    style={{ borderRightColor: 'transparent', borderBottomColor: 'transparent' }}
                                ></div>
                                <span className={cn("text-4xl font-bold",
                                    result.totalScore >= 80 ? "text-emerald-400" : result.totalScore >= 50 ? "text-yellow-400" : "text-red-400"
                                )}>{result.totalScore}</span>
                            </div>
                            <h3 className="mt-4 text-xl font-medium text-slate-300">Match Score</h3>
                            <div className="mt-2 text-sm px-3 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                                {result.recommendation}
                            </div>
                        </div>

                        <div className="md:col-span-2 bg-slate-900/50 border border-slate-800 rounded-2xl p-8 relative">
                            <h3 className="text-xl font-semibold mb-4 text-blue-400">Professional Summary</h3>
                            <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                                {result.summary}
                            </p>
                        </div>
                    </div>

                    {/* Detailed Breakdown */}
                    <div className="grid md:grid-cols-2 gap-6">
                        <ScoreCard title="Education Match" data={result.criteriaBreakdown.education} icon="🎓" />
                        <ScoreCard title="Experience Match" data={result.criteriaBreakdown.experience} icon="💼" />
                        <ScoreCard title="Skills Match" data={result.criteriaBreakdown.skills} icon="⚡" />
                        <ScoreCard title="Presentation" data={result.criteriaBreakdown.presentation} icon="📝" />
                    </div>

                    {/* Strengths & Weaknesses */}
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="bg-emerald-950/20 border border-emerald-500/20 rounded-2xl p-6">
                            <h3 className="text-lg font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                                <CheckCircle className="w-5 h-5" /> Strong Points
                            </h3>
                            <ul className="space-y-2">
                                {result.strengths.map((item, i) => (
                                    <li key={i} className="flex gap-2 text-slate-300 text-sm">
                                        <span className="text-emerald-500">•</span> {item}
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="bg-red-950/20 border border-red-500/20 rounded-2xl p-6">
                            <h3 className="text-lg font-semibold text-red-400 mb-4 flex items-center gap-2">
                                <XCircle className="w-5 h-5" /> Weak Points
                            </h3>
                            <ul className="space-y-2">
                                {result.weaknesses.map((item, i) => (
                                    <li key={i} className="flex gap-2 text-slate-300 text-sm">
                                        <span className="text-red-500">•</span> {item}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                </div>
            )}
        </div>
    );
}
