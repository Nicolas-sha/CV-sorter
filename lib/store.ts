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
