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
        tempFilePath = join(tmpdir(), `cv-${Date.now()}.pdf`);
        await writeFile(tempFilePath, buffer);

        // Upload file to Gemini
        const uploadResult = await fileManager.uploadFile(tempFilePath, {
            mimeType: 'application/pdf',
            displayName: file.name,
        });

        console.log(`Uploaded file: ${uploadResult.file.uri}`);

        const jobTitle = formData.get('jobTitle') as string || 'General Role';
        const minEducation = formData.get('minEducation') as string || 'N/A';
        const experienceLevel = formData.get('experienceLevel') as string || 'N/A';
        const keySkills = formData.get('keySkills') as string || 'N/A';

        console.log(`Analyzing for: ${jobTitle}`);

        // Structured prompt for full analysis with custom criteria
        const prompt = `
      Tu es un expert en recrutement RH. Ton objectif est de noter ce CV pour le poste suivant :
      
      POSTE VISÉ : ${jobTitle}
      
      CRITÈRES SPÉCIFIQUES REQUIS :
      - Compétences Clés : ${keySkills}
      - Expérience Requise : ${experienceLevel}
      - Formation Requise : ${minEducation}

      Analyse le CV fourni et donne un score de "Match" (correspondance) par rapport à CES critères précis.

      CRITÈRES DE NOTATION :
      1. **Formation** : Le candidat a-t-il le diplôme requis (${minEducation}) ?
      2. **Expérience** : L'expérience correspond-elle au niveau attendu (${experienceLevel}) pour le poste de ${jobTitle} ?
      3. **Compétences** : Possède-t-il les compétences clés (${keySkills}) ?
      4. **Présentation** : Clarté, structure et orthographe.

      IMPORTANT POUR LE FORMAT DU TEXTE :
      - N'utilise PAS de gras (**texte**) ni d'italique.
      - Utilise uniquement des puces simples (*) pour les listes.
      - Reste factuel et professionnel.

      Rends-moi STRICTEMENT un objet JSON avec cette structure (pas de markdown autour du JSON) :
      {
        "totalScore": number (0-100) (Score de pertinence global pour le poste),
        "summary": "Résumé professionnel du candidat par rapport au poste visé (texte brut sans markdown)",
        "strengths": ["Force pertinente pour le poste 1", "Force 2", "Force 3"],
        "weaknesses": ["Lacune par rapport au poste 1", "Lacune 2"],
        "criteriaBreakdown": {
          "education": { "score": number (0-10), "comment": "Commentaire sur la formation par rapport au requis" },
          "experience": { "score": number (0-10), "comment": "Commentaire sur l'expérience par rapport au requis" },
          "skills": { "score": number (0-10), "comment": "Commentaire sur les compétences techniques demandées" },
          "presentation": { "score": number (0-10), "comment": "Commentaire général" }
        },
        "recommendation": "Recruter | Considérer | Rejeter"
      }
    `;

        // Retry logic for 503 Overloaded errors
        let result;
        let attempt = 0;
        const maxRetries = 3;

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
                if ((error.message.includes('503') || error.message.includes('overloaded')) && attempt < maxRetries) {
                    console.log(`Attempt ${attempt} failed (503 Overloaded). Retrying in 2 seconds...`);
                    await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2s
                } else {
                    throw error; // Other error or max retries reached
                }
            }
        }

        if (!result) {
            throw new Error('Failed to generate content after retries.');
        }

        const response = await result.response;
        const text = response.text();

        // Clean up potential markdown code blocks if the model ignores the instruction
        const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();

        let analysis;
        try {
            analysis = JSON.parse(jsonString);
        } catch (e) {
            console.error('JSON Parse Error:', jsonString);
            // Fallback for simple summary if JSON fails
            return NextResponse.json({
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

        // Clean up temp file
        await unlink(tempFilePath);

        return NextResponse.json(analysis);

    } catch (error) {
        console.error('API Error:', error);

        // Clean up temp file if it exists
        if (tempFilePath) {
            try {
                await unlink(tempFilePath);
            } catch { }
        }

        return NextResponse.json({
            error: 'Internal Server Error',
            details: error instanceof Error ? error.message : 'Unknown error'
        }, { status: 500 });
    }
}
