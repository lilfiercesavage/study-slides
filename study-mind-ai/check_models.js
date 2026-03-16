import fs from 'fs';

const envFile = fs.readFileSync('.env.local', 'utf8');
const apiKey = envFile.split('=')[1].trim();

async function run() {
  console.log('Fetching available models for key:', apiKey.substring(0, 10) + '...');
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + apiKey);
  const data = await response.json();
  
  if (data.models) {
    data.models.forEach(model => {
      console.log(`- ${model.name}`);
      console.log(`  Support: ${model.supportedGenerationMethods.join(', ')}`);
    });
  } else {
    console.error('Error fetching models:', JSON.stringify(data, null, 2));
  }
}

run().catch(console.error);
