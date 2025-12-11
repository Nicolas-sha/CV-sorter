import { notFound } from 'next/navigation';
import { getJob } from '@/lib/store';
import { ArrowLeft, Briefcase, GraduationCap, Award, ChartBar } from 'lucide-react';
import Link from 'next/link';
import CVAnalyzer from '@/components/CVAnalyzer';

// This is a server component
export default async function JobPage({ params }: { params: { id: string } }) {
    const { id } = await params; // Next.js 15+ allows awaiting params, in 16 it might be required or synchronous. Let's assume standard behavior.
    // Actually in Next.js 15 params promise is a thing.

    const job = await getJob(id);

    if (!job) {
        notFound();
    }

    return (
        <main className="min-h-screen bg-slate-950 text-slate-100 p-8 font-sans">
            <div className="max-w-6xl mx-auto space-y-8">

                {/* Navigation */}
                <div>
                    <Link href="/" className="inline-flex items-center text-slate-400 hover:text-blue-400 transition-colors">
                        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
                    </Link>
                </div>

                {/* Job Decor Header */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-32 bg-blue-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>

                    <div className="relative z-10">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div>
                                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">{job.title}</h1>
                                <p className="text-slate-400 max-w-2xl">{job.description || "No description provided."}</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-sm font-medium">
                                    {job.criteria.experienceLevel || "Any Level"}
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 pt-8 border-t border-slate-800">
                            <div className="flex items-start gap-3">
                                <div className="p-2 bg-blue-500/10 rounded-lg">
                                    <ChartBar className="w-5 h-5 text-blue-400" />
                                </div>
                                <div>
                                    <span className="block text-xs text-slate-500 uppercase tracking-wider font-medium">Key Skills</span>
                                    <span className="text-slate-300 text-sm">{job.criteria.keySkills}</span>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="p-2 bg-emerald-500/10 rounded-lg">
                                    <GraduationCap className="w-5 h-5 text-emerald-400" />
                                </div>
                                <div>
                                    <span className="block text-xs text-slate-500 uppercase tracking-wider font-medium">Education</span>
                                    <span className="text-slate-300 text-sm">{job.criteria.minEducation}</span>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <div className="p-2 bg-purple-500/10 rounded-lg">
                                    <Briefcase className="w-5 h-5 text-purple-400" />
                                </div>
                                <div>
                                    <span className="block text-xs text-slate-500 uppercase tracking-wider font-medium">Experience</span>
                                    <span className="text-slate-300 text-sm">{job.criteria.experienceLevel}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Analyzer Section */}
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold text-slate-300">Candidate Analysis</h2>
                    <CVAnalyzer job={job} />
                </div>

            </div>
        </main>
    );
}
