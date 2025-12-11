import { NextRequest, NextResponse } from 'next/server';
import { getJobs, saveJob } from '@/lib/store';
import { Job, JobCriteria } from '@/types';
import { randomUUID } from 'crypto';

export async function GET() {
    const jobs = await getJobs();
    return NextResponse.json(jobs);
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const criteria: JobCriteria = {
            jobTitle: body.jobTitle,
            minEducation: body.minEducation,
            experienceLevel: body.experienceLevel,
            keySkills: body.keySkills,
        };

        const newJob: Job = {
            id: randomUUID(),
            title: body.jobTitle, // Use job title as main title for now
            description: body.description || '',
            createdAt: new Date().toISOString(),
            criteria: criteria,
            colorTheme: body.colorTheme || 'blue', // Default theme
        };

        await saveJob(newJob);

        return NextResponse.json(newJob);
    } catch (error) {
        console.error('Error creating job:', error);
        return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
    }
}
