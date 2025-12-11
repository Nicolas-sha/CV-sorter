import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = 'AIzaSyDbRw-f3oTGhdPgmqWeOlTe8NQ1z1HRXks';
const genAI = new GoogleGenerativeAI(apiKey);

async function listModels() {
    try {
        // There isn't a direct listModels on the main class in some versions,
        // but usually it's genAI.getGenerativeModel... no.
        // We have to use the model manager if exposed, or try a known model.

        // Actually, let's try to just use the one we want and catch the specific error
        // OR we can make a raw fetch call to the API to list models if the SDK is obscure.

        console.log('Fetching models via raw API...');
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
        const data = await response.json();

        if (data.models) {
            console.log('Available Models:');
            data.models.forEach(m => {
                console.log(`- ${m.name}`);
                if (m.supportedGenerationMethods) {
                    console.log(`  Methods: ${m.supportedGenerationMethods.join(', ')}`);
                }
            });
        } else {
            console.log('No models found or error:', data);
        }

    } catch (error) {
        console.error('Error:', error);
    }
}

listModels();
