'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Plus, Briefcase, ChevronRight, Loader2, Sparkles, FileText, LogOut } from 'lucide-react';
import { Job } from '@/types';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';

export default function Dashboard() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const { logout } = useAuth();

  const [extracting, setExtracting] = useState(false);

  // Create Form State
  const [newJob, setNewJob] = useState({
    jobTitle: '',
    minEducation: '',
    experienceLevel: '',
    keySkills: ''
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const res = await fetch('/api/jobs');
      if (res.ok) {
        const data = await res.json();
        setJobs(data);
      }
    } catch (error) {
      console.error('Failed to fetch jobs', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJDUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setExtracting(true);

      const formData = new FormData();
      formData.append('file', file);

      try {
        const res = await fetch('/api/extract-criteria', {
          method: 'POST',
          body: formData,
        });

        if (res.ok) {
          const data = await res.json();
          // Pre-fill form with extracted data
          setNewJob({
            jobTitle: data.jobTitle || '',
            minEducation: data.minEducation || '',
            experienceLevel: data.experienceLevel || '',
            keySkills: data.keySkills || ''
          });
        }
      } catch (error) {
        console.error('Failed to extract criteria', error);
      } finally {
        setExtracting(false);
      }
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newJob),
      });

      if (res.ok) {
        await fetchJobs();
        setShowCreateForm(false);
        setNewJob({ jobTitle: '', minEducation: '', experienceLevel: '', keySkills: '' });
      }
    } catch (error) {
      console.error('Failed to create job', error);
    } finally {
      setCreating(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setNewJob({ ...newJob, [e.target.name]: e.target.value });
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-12">

        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
              Recruitment Hub
            </h1>
            <p className="text-slate-400 mt-2">Manage your open positions and analyze candidates.</p>
          </div>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl flex items-center gap-2 font-medium transition-all shadow-lg shadow-blue-500/20"
          >
            {showCreateForm ? 'Cancel' : <><Plus className="w-5 h-5" /> New Position</>}
          </button>
          <button
            onClick={logout}
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-4 py-3 rounded-xl flex items-center gap-2 font-medium transition-all border border-slate-700"
            title="Se déconnecter"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        {/* Create Form Modal / Expandable */}
        {showCreateForm && (
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-8 animate-in fade-in slide-in-from-top-4">

            {/* JD PDF Upload Zone */}
            <div className="mb-8 border-2 border-dashed border-slate-700 bg-slate-950/50 rounded-xl p-6 text-center hover:border-blue-500/50 transition-colors relative">
              <input
                type="file"
                id="jd-upload"
                className="hidden"
                accept=".pdf"
                onChange={handleJDUpload}
              />
              <label htmlFor="jd-upload" className="cursor-pointer flex flex-col items-center gap-2">
                {extracting ? (
                  <>
                    <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
                    <span className="text-sm text-blue-300">AI is reading the Job Description...</span>
                  </>
                ) : (
                  <>
                    <FileText className="w-8 h-8 text-slate-500" />
                    <span className="font-medium text-slate-300">Autofill from PDF</span>
                    <span className="text-sm text-slate-500">Upload a Job Description to automatically extract criteria</span>
                  </>
                )}
              </label>
            </div>

            <form onSubmit={handleCreateJob} className="space-y-6">
              <h2 className="text-xl font-semibold text-blue-400 flex items-center gap-2">
                <Sparkles className="w-5 h-5" /> Define New Position
              </h2>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Job Title</label>
                  <input
                    required
                    type="text"
                    name="jobTitle"
                    value={newJob.jobTitle}
                    onChange={handleChange}
                    placeholder="e.g. Senior Product Designer"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-slate-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Experience Level</label>
                  <select
                    name="experienceLevel"
                    value={newJob.experienceLevel}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-slate-100 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">Select Level</option>
                    <option value="Internship">Internship</option>
                    <option value="Junior (0-2 years)">Junior (0-2 years)</option>
                    <option value="Mid-Level (3-5 years)">Mid-Level (3-5 years)</option>
                    <option value="Senior (5+ years)">Senior (5+ years)</option>
                    <option value="Lead / Manager">Lead / Manager</option>
                    <option value="Executive">Executive</option>
                  </select>
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Minimum Education</label>
                  <input
                    type="text"
                    name="minEducation"
                    value={newJob.minEducation}
                    onChange={handleChange}
                    placeholder="e.g. Bachelor's Degree"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-slate-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Key Skills</label>
                  <input
                    type="text"
                    name="keySkills"
                    value={newJob.keySkills}
                    onChange={handleChange}
                    placeholder="e.g. Figma, Prototyping, User Research"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-slate-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  type="submit"
                  disabled={creating}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3 rounded-xl font-medium transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex items-center gap-2"
                >
                  {creating ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create Position'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Job Grid */}
        {loading ? (
          <div className="text-center py-20 text-slate-500 flex flex-col items-center">
            <Loader2 className="w-8 h-8 animate-spin mb-4" />
            Loading your positions...
          </div>
        ) : jobs.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-slate-800 rounded-2xl">
            <Briefcase className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-slate-400">No active positions</h3>
            <p className="text-slate-500 mt-2">Create your first job description to start analyzing CVs.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map((job) => (
              <Link key={job.id} href={`/jobs/${job.id}`}>
                <div className="group bg-slate-900 border border-slate-800 hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-500/10 rounded-2xl p-6 transition-all duration-300 h-full flex flex-col cursor-pointer">
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 bg-slate-800 rounded-xl group-hover:bg-blue-500/20 transition-colors">
                      <Briefcase className="w-6 h-6 text-slate-400 group-hover:text-blue-400" />
                    </div>
                    <span className="text-xs text-slate-500 bg-slate-950 px-2 py-1 rounded border border-slate-800">
                      {new Date(job.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold text-slate-100 mb-2 group-hover:text-blue-400 transition-colors">
                    {job.title}
                  </h3>
                  <div className="space-y-2 mb-6 flex-grow">
                    <p className="text-sm text-slate-400 line-clamp-2">
                      <span className="text-slate-500">Skills:</span> {job.criteria.keySkills}
                    </p>
                  </div>
                  <div className="flex items-center text-blue-400 text-sm font-medium mt-auto group-hover:translate-x-1 transition-transform">
                    Open Dashboard <ChevronRight className="w-4 h-4 ml-1" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

      </div>
    </main>
  );
}
