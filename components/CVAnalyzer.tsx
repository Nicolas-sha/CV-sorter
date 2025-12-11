'use client';

import { useState, useEffect } from 'react';
import { Upload, FileText, Loader2, CheckCircle, XCircle, Users, Trophy, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Job, AnalysisResult, Candidate } from '@/types';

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
    const [error, setError] = useState<string | null>(null);
    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);

    // Fetch candidates on load
    useEffect(() => {
        fetchCandidates();
    }, [job.id]);

    const fetchCandidates = async () => {
        try {
            const res = await fetch(`/api/candidates?jobId=${job.id}`);
            if (res.ok) {
                setCandidates(await res.json());
            }
        } catch (e) { console.error(e); }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const analyzeCV = async () => {
        if (!file) return;

        setAnalyzing(true);
        setError(null);
        setSelectedCandidate(null); // Clear previous selection during new analysis

        const formData = new FormData();
        formData.append('file', file);
        formData.append('jobId', job.id);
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
                throw new Error(errorData.details || 'Analysis failed');
            }

            const result: AnalysisResult = await response.json();

            // Auto-refresh list and select the new candidate (we could optimize this by pushing to state directly but fetch is safer)
            await fetchCandidates();

            // We manually construct a temporary candidate object to show immediately or just rely on fetch
            // Let's rely on fetch, but select the top one or finding it might be tricky if we don't have ID.
            // Actually, since we want to show the specific result, let's just set it.
            // But wait, the user wants "Ranking". So showing the ranking is priority.

        } catch (err: any) {
            setError(err.message || 'An error occurred.');
        } finally {
            setAnalyzing(false);
            setFile(null); // Reset file input
        }
    };

    const clearCandidates = async () => {
        if (!confirm('Are you sure you want to clear the leaderboard? This action cannot be undone.')) return;

        try {
            const res = await fetch(`/api/candidates?jobId=${job.id}`, { method: 'DELETE' });
            if (res.ok) {
                setCandidates([]);
                setSelectedCandidate(null);
            }
        } catch (e) { console.error('Failed to clear candidates'); }
    };

    return (
        <div className="space-y-8">

            {/* Upload & Leaderboard Layout */}
            <div className="grid lg:grid-cols-3 gap-8">

                {/* Left: Upload Zone */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                        <h3 className="text-lg font-semibold text-slate-300 mb-4 flex items-center gap-2">
                            <Upload className="w-5 h-5 text-blue-400" /> New Analysis
                        </h3>
                        <div className="flex flex-col gap-4">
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
                                        <span className="text-sm font-medium text-emerald-300 text-center px-4 truncate w-full">{file.name}</span>
                                    </>
                                ) : (
                                    <>
                                        <Upload className="w-8 h-8 text-slate-500 mb-2" />
                                        <span className="text-sm text-slate-400">Click to upload CV (PDF)</span>
                                    </>
                                )}
                            </label>

                            <button
                                onClick={analyzeCV}
                                disabled={!file || analyzing}
                                className={cn(
                                    "w-full py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2",
                                    file && !analyzing
                                        ? "bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20"
                                        : "bg-slate-800 text-slate-600 cursor-not-allowed"
                                )}
                            >
                                {analyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Analyze & Rank'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Right: Leaderboard */}
                <div className="lg:col-span-2">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                        <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                            <h3 className="text-lg font-semibold text-slate-300 flex items-center gap-2">
                                <Trophy className="w-5 h-5 text-yellow-500" /> Leaderboard
                            </h3>
                            <div className="flex items-center gap-4">
                                <span className="text-sm text-slate-500">{candidates.length} Candidates</span>
                                {candidates.length > 0 && (
                                    <button
                                        onClick={clearCandidates}
                                        className="text-slate-500 hover:text-red-400 transition-colors p-2 rounded-lg hover:bg-slate-800"
                                        title="Clear leaderboard"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {candidates.length === 0 ? (
                            <div className="p-12 text-center text-slate-500">
                                <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                <p>No candidates analyzed yet.</p>
                            </div>
                        ) : (
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-950/50 text-slate-400 font-medium">
                                    <tr>
                                        <th className="px-6 py-4">Rank</th>
                                        <th className="px-6 py-4">Candidate</th>
                                        <th className="px-6 py-4">Score</th>
                                        <th className="px-6 py-4">Status</th>
                                        <th className="px-6 py-4">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800">
                                    {candidates.map((candidate, index) => (
                                        <tr
                                            key={candidate.id}
                                            onClick={() => setSelectedCandidate(candidate)}
                                            className={cn(
                                                "hover:bg-slate-800/50 cursor-pointer transition-colors",
                                                selectedCandidate?.id === candidate.id ? "bg-blue-500/10" : ""
                                            )}
                                        >
                                            <td className="px-6 py-4 font-mono text-slate-500">#{index + 1}</td>
                                            <td className="px-6 py-4 font-medium text-slate-200">
                                                {candidate.name}
                                                <div className="text-xs text-slate-500 font-normal">{candidate.fileName}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={cn(
                                                    "font-bold px-2 py-1 rounded text-xs",
                                                    candidate.score >= 80 ? "bg-emerald-500/10 text-emerald-400" :
                                                        candidate.score >= 50 ? "bg-yellow-500/10 text-yellow-400" : "bg-red-500/10 text-red-400"
                                                )}>
                                                    {candidate.score}%
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-slate-400">{candidate.analysis.recommendation}</td>
                                            <td className="px-6 py-4">
                                                <span className="text-blue-400 hover:text-blue-300 font-medium text-xs">View Report</span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-center">
                    {error}
                </div>
            )}

            {/* Detail View (Displayed when selected) */}
            {selectedCandidate && (
                <div className="animate-in fade-in slide-in-from-bottom-8 duration-500 pt-8 border-t border-slate-800 mt-8">
                    <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                        <span className="w-2 h-8 bg-blue-500 rounded-full"></span>
                        Analysis Report: <span className="text-blue-400">{selectedCandidate.name}</span>
                    </h2>

                    {/* Top Score Card reused from previous AnalysisResult logic */}
                    <div className="grid md:grid-cols-3 gap-6 mb-8">
                        <div className="md:col-span-1 bg-slate-900/50 border border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
                            <div className="relative flex items-center justify-center w-32 h-32">
                                <div className="absolute inset-0 rounded-full border-4 border-slate-700"></div>
                                <div
                                    className={cn("absolute inset-0 rounded-full border-4 border-t-transparent animate-spin-slow",
                                        selectedCandidate.score >= 80 ? "border-emerald-500" : selectedCandidate.score >= 50 ? "border-yellow-500" : "border-red-500"
                                    )}
                                    style={{ borderRightColor: 'transparent', borderBottomColor: 'transparent' }}
                                ></div>
                                <span className={cn("text-4xl font-bold",
                                    selectedCandidate.score >= 80 ? "text-emerald-400" : selectedCandidate.score >= 50 ? "text-yellow-400" : "text-red-400"
                                )}>{selectedCandidate.score}</span>
                            </div>
                            <h3 className="mt-4 text-xl font-medium text-slate-300">Match Score</h3>
                            <div className="mt-2 text-sm px-3 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                                {selectedCandidate.analysis.recommendation}
                            </div>
                        </div>

                        <div className="md:col-span-2 bg-slate-900/50 border border-slate-800 rounded-2xl p-8">
                            <h3 className="text-xl font-semibold mb-4 text-blue-400">Professional Summary</h3>
                            <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                                {selectedCandidate.analysis.summary}
                            </p>
                        </div>
                    </div>

                    {/* Detailed Breakdown */}
                    <div className="grid md:grid-cols-2 gap-6 mb-8">
                        <ScoreCard title="Education Match" data={selectedCandidate.analysis.criteriaBreakdown.education} icon="🎓" />
                        <ScoreCard title="Experience Match" data={selectedCandidate.analysis.criteriaBreakdown.experience} icon="💼" />
                        <ScoreCard title="Skills Match" data={selectedCandidate.analysis.criteriaBreakdown.skills} icon="⚡" />
                        <ScoreCard title="Presentation" data={selectedCandidate.analysis.criteriaBreakdown.presentation} icon="📝" />
                    </div>

                    {/* Strengths & Weaknesses */}
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="bg-emerald-950/20 border border-emerald-500/20 rounded-2xl p-6">
                            <h3 className="text-lg font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                                <CheckCircle className="w-5 h-5" /> Strong Points
                            </h3>
                            <ul className="space-y-2">
                                {selectedCandidate.analysis.strengths.map((item, i) => (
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
                                {selectedCandidate.analysis.weaknesses.map((item, i) => (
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
