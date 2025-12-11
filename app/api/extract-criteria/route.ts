import { NextRequest, NextResponse } from 'next/server';
import { GoogleAIFileManager } from '@google/generative-ai/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { writeFile, unlink } from 'fs/promises';
import path from 'path';
import os from 'os';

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
        const buffer = Buffer.from(await file.arrayBuffer());
        const tempDir = os.tmpdir();
        tempFilePath = path.join(tempDir, `jd-${Date.now()}.pdf`);
        await writeFile(tempFilePath, buffer);

        // Upload to Gemini
        const uploadResult = await fileManager.uploadFile(tempFilePath, {
            mimeType: 'application/pdf',
            displayName: file.name,
        });

        console.log(`Uploaded JD: ${uploadResult.file.uri}`);

        // Prompt for extraction
        const prompt = `
      You are an expert HR Assistant.
      Extract the key requirements from this Job Description PDF.
      
      Return a STRICT JSON object with these exact keys:
      {
        "jobTitle": "The exact job title mentioned",
        "minEducation": "Minimum education requirement (e.g. Master, Bachelor, or None)",
        "experienceLevel": "Experience required (e.g. Junior 0-2y, Senior 5y+)",
        "keySkills": "Comma separated list of the top 5-7 hard/soft skills required",
        "description": "A very brief 1-sentence summary of the role"
      }
      
      If information is missing, use "Not specified".
      Do not include markdown formatting like \`\`\`json. Just the raw JSON.
    `;

        // Retry logic for 503 errors (reusing same robust logic)
        let result;
        let attempt = 0;
        const maxRetries = 3;

        while (attempt < maxRetries) {
            try {
                attempt++;
                result = await model.generateContent([
                    {
                        fileData: {
                            mimeType: uploadResult.file.mimeType,
                            fileUri: uploadResult.file.uri,
                        },
                    },
                    { text: prompt },
                ]);
                break;
            } catch (error: any) {
                if ((error.message.includes('503') || error.message.includes('overloaded')) && attempt < maxRetries) {
                    await new Promise(resolve => setTimeout(resolve, 2000));
                } else {
                    throw error;
                }
            }
        }

        if (!result) throw new Error('Failed to extract criteria');

        const response = await result.response;
        const text = response.text();
        const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();

        const extractedData = JSON.parse(jsonString);

        // Cleanup
        await unlink(tempFilePath);

        return NextResponse.json(extractedData);

    } catch (error) {
        console.error('JD Extraction Error:', error);
        if (tempFilePath) await unlink(tempFilePath).catch(() => { });
        return NextResponse.json({ error: 'Failed to process Job Description' }, { status: 500 });
    }
}
