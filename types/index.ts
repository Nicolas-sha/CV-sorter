export interface AnalysisResult {
  candidateName: string; // New field for Leaderboard
  totalScore: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  criteriaBreakdown: {
    education: { score: number; comment: string };
    experience: { score: number; comment: string };
    skills: { score: number; comment: string };
    presentation: { score: number; comment: string };
  };
  recommendation: string;
}

export interface Candidate {
  id: string;
  jobId: string;
  name: string;
  email?: string;
  score: number;
  analysis: AnalysisResult;
  createdAt: string;
  fileName: string;
}

export interface JobCriteria {
  jobTitle: string;
  minEducation: string;
  experienceLevel: string;
  keySkills: string;
}

export interface Job {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  criteria: JobCriteria;
  colorTheme?: string; // For the "decor"
}
