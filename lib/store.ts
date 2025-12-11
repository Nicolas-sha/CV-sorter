import fs from 'fs/promises';
import path from 'path';
import { Job } from '@/types';

const DATA_FILE = path.join(process.cwd(), 'data', 'jobs.json');

// Helper to read jobs
export async function getJobs(): Promise<Job[]> {
    try {
        const data = await fs.readFile(DATA_FILE, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        // If file doesn't exist or is empty, return empty array
        return [];
    }
}

// Helper to get a single job
export async function getJob(id: string): Promise<Job | undefined> {
    const jobs = await getJobs();
    return jobs.find((job) => job.id === id);
}

// Helper to save a job
export async function saveJob(job: Job): Promise<void> {
    const jobs = await getJobs();
    jobs.push(job);
    await fs.writeFile(DATA_FILE, JSON.stringify(jobs, null, 2));
}

// Helper to delete a job (optional but good to have)
export async function deleteJob(id: string): Promise<void> {
    const jobs = await getJobs();
    const newJobs = jobs.filter((job) => job.id !== id);
    await fs.writeFile(DATA_FILE, JSON.stringify(newJobs, null, 2));
}

// --- Candidates Store ---

import { Candidate } from '@/types';
const CANDIDATES_FILE = path.join(process.cwd(), 'data', 'candidates.json');

export async function getCandidates(jobId: string): Promise<Candidate[]> {
    try {
        const data = await fs.readFile(CANDIDATES_FILE, 'utf-8');
        const allCandidates: Candidate[] = JSON.parse(data);
        return allCandidates.filter(c => c.jobId === jobId).sort((a, b) => b.score - a.score); // Sort by score DESC
    } catch (error) {
        return [];
    }
}

export async function saveCandidate(candidate: Candidate): Promise<void> {
    try {
        let allCandidates: Candidate[] = [];
        try {
            const data = await fs.readFile(CANDIDATES_FILE, 'utf-8');
            allCandidates = JSON.parse(data);
        } catch (e) { /* ignore */ }

        allCandidates.push(candidate);
        await fs.writeFile(CANDIDATES_FILE, JSON.stringify(allCandidates, null, 2));
    } catch (error) {
        console.error("Failed to save candidate", error);
    }
}

export async function deleteCandidates(jobId: string): Promise<void> {
    try {
        const data = await fs.readFile(CANDIDATES_FILE, 'utf-8');
        const allCandidates: Candidate[] = JSON.parse(data);
        const newCandidates = allCandidates.filter(c => c.jobId !== jobId);
        await fs.writeFile(CANDIDATES_FILE, JSON.stringify(newCandidates, null, 2));
    } catch (error) {
        console.error("Failed to delete candidates", error);
    }
}
