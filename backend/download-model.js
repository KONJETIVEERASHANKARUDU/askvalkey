# Pre-download the all-MiniLM-L6-v2 embedding model
# Run once before the event: node download-model.js
import { pipeline } from '@xenova/transformers';

console.log('Downloading Xenova/all-MiniLM-L6-v2 (~90MB)...');
const p = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
console.log('Model downloaded and cached. You are ready!');
process.exit(0);
