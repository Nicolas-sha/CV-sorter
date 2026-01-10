import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { GoogleAIFileManager } from '@google/generative-ai/server';
import { writeFile, unlink } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const fileManager = new GoogleAIFileManager(process.env.GEMINI_API_KEY || '');
const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });

export async function POST(req: NextRequest) {
    let tempFilePath = '';

    try {
        const formData = await req.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
        }

        // Save file temporarily
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Determine extension and mime type
        const extension = file.name.split('.').pop()?.toLowerCase() || 'bin';
        const mimeType = file.type || 'application/octet-stream';

        tempFilePath = join(tmpdir(), `cv-${Date.now()}.${extension}`);
        await writeFile(tempFilePath, buffer);

        // Upload file to Gemini with correct mime type
        const uploadResult = await fileManager.uploadFile(tempFilePath, {
            mimeType: mimeType,
            displayName: file.name,
        });

        console.log(`Uploaded file: ${uploadResult.file.uri}`);

        const jobId = formData.get('jobId') as string; // NOW REQUIRED
        const jobTitle = formData.get('jobTitle') as string || 'General Role';
        const minEducation = formData.get('minEducation') as string || 'N/A';
        const experienceLevel = formData.get('experienceLevel') as string || 'N/A';
        const keySkills = formData.get('keySkills') as string || 'N/A';

        console.log(`Analyzing for: ${jobTitle}`);

        // Structured prompt for full analysis with custom criteria
        const prompt = `
      Tu es un expert en recrutement. 
      CONTEXTE: Recrutement pour le poste de "${jobTitle}".
      CRITÈRES:
      - Skills: ${keySkills}
      - Exp: ${experienceLevel}
      - Form: ${minEducation}

      TÂCHE: Analyse ce CV.
      
      FORMAT DE SORTIE (JSON PUR):
      {
        "candidateName": "Nom Prénom (extrait du CV, ou 'Candidat Inconnu' si introuvable)",
        "totalScore": number (0-100),
        "summary": "Résumé concis (max 3 phrases)",
        "strengths": ["Force 1", "Force 2"],
        "weaknesses": ["Faiblesse 1", "Faiblesse 2"],
        "criteriaBreakdown": {
          "education": { "score": number (0-10), "comment": "Court commentaire" },
          "experience": { "score": number (0-10), "comment": "Court commentaire" },
          "skills": { "score": number (0-10), "comment": "Court commentaire" },
          "presentation": { "score": number (0-10), "comment": "Court commentaire" }
        },
        "recommendation": "Recruter | Considérer | Rejeter"
      }
    `;

        // Retry logic for 503 Overloaded errors
        let result;
        let attempt = 0;
        const maxRetries = 5; // Increased from 3

        while (attempt < maxRetries) {
            try {
                attempt++;
                const generationResult = await model.generateContent([
                    {
                        fileData: {
                            mimeType: uploadResult.file.mimeType,
                            fileUri: uploadResult.file.uri,
                        },
                    },
                    { text: prompt },
                ]);

                result = generationResult;
                break; // Success, exit loop

            } catch (error: any) {
                console.error(`Attempt ${attempt} failed:`, error.message);

                if ((error.message.includes('503') || error.message.includes('overloaded')) && attempt < maxRetries) {
                    const waitTime = 2000 * attempt; // Exponential-ish backoff (2s, 4s, 6s, 8s)
                    console.log(`Retrying in ${waitTime / 1000} seconds...`);
                    await new Promise(resolve => setTimeout(resolve, waitTime));
                } else {
                    throw error; // Other error (including 429) or max retries reached
                }
            }
        }

        if (!result) {
            throw new Error('Failed to generate content after retries.');
        }

        const response = await result.response;
        const text = response.text();

        console.log("Raw AI Response:", text.substring(0, 200) + "..."); // Log first 200 chars for debug

        // Clean up potential markdown code blocks if the model ignores the instruction
        const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();

        let analysis;
        try {
            analysis = JSON.parse(jsonString);
        } catch (e) {
            console.error('JSON Parse Error:', jsonString);
            // Fallback for simple summary if JSON fails
            return NextResponse.json({
                candidateName: "Analysis Error",
                summary: text,
                totalScore: 0,
                strengths: [],
                weaknesses: [],
                criteriaBreakdown: {
                    education: { score: 0, comment: "" },
                    experience: { score: 0, comment: "" },
                    skills: { score: 0, comment: "" },
                    presentation: { score: 0, comment: "" }
                },
                recommendation: "Erreur d'analyse"
            });
        }

        // Save Candidate if jobId is present
        if (jobId) {
            const { randomUUID } = await import('crypto');
            const { saveCandidate } = await import('@/lib/store');

            await saveCandidate({
                id: randomUUID(),
                jobId: jobId,
                name: analysis.candidateName || 'Unknown Candidate',
                score: analysis.totalScore,
                fileName: file.name,
                createdAt: new Date().toISOString(),
                analysis: analysis
            });
        }

        // Clean up temp file
        await unlink(tempFilePath);

        return NextResponse.json(analysis);

    } catch (error: any) {
        console.error('API Error:', error);

        // Clean up temp file if it exists
        if (tempFilePath) {
            try {
                await unlink(tempFilePath);
            } catch { }
        }

        const errorMsg = error.message || '';

        // Detect specific error types
        let userMessage = 'Erreur interne du serveur';
        let status = 500;

        if (errorMsg.includes('429') || errorMsg.includes('Quota exceeded')) {
            userMessage = 'Quota Gemini Free dépassé (429). Veuillez attendre ~1 minute.';
            status = 429;
        } else if (errorMsg.includes('Unable to process') || errorMsg.includes('Could not parse') || errorMsg.includes('INVALID_ARGUMENT')) {
            userMessage = 'Fichier illisible. Vérifiez que le PDF/Image n\'est pas corrompu ou protégé par mot de passe.';
            status = 400;
        } else if (errorMsg.includes('not supported') || errorMsg.includes('Unsupported')) {
            userMessage = 'Format de fichier non supporté. Utilisez PDF, JPG ou PNG.';
            status = 400;
        } else if (errorMsg.includes('too large') || errorMsg.includes('size')) {
            userMessage = 'Fichier trop volumineux. Essayez un fichier plus léger.';
            status = 400;
        } else if (errorMsg.includes('empty') || errorMsg.includes('no text')) {
            userMessage = 'Le fichier semble vide ou ne contient pas de texte lisible.';
            status = 400;
        }

        return NextResponse.json({
            error: userMessage,
            details: error instanceof Error ? error.message : 'Unknown error'
        }, { status });
    }
}
