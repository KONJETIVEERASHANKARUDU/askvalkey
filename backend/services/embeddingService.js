// Embedding service — uses @xenova/transformers (all-MiniLM-L6-v2, 384 dims)
// Falls back to bag-of-words if model is unavailable (e.g. offline at event)

let pipeline = null;
let pipelineLoading = false;
let pipelineReady = false;

async function loadPipeline() {
  if (pipelineReady || pipelineLoading) return;
  pipelineLoading = true;
  try {
    const { pipeline: createPipeline } = await import('@xenova/transformers');
    pipeline = await createPipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    pipelineReady = true;
    console.log('[Embedding] Transformer model loaded');
  } catch (err) {
    console.warn('[Embedding] Model unavailable, using bag-of-words fallback:', err.message);
  } finally {
    pipelineLoading = false;
  }
}

// Start loading in background immediately
loadPipeline().catch(() => {});

export async function generateEmbedding(text) {
  if (!pipelineReady) {
    // Try to load synchronously (might be cached)
    await loadPipeline();
  }

  if (pipelineReady && pipeline) {
    const output = await pipeline(text, { pooling: 'mean', normalize: true });
    return Array.from(output.data);
  }

  // Fallback: bag-of-words cosine-ready vector
  return bagOfWordsEmbedding(text);
}

export function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    magA += vecA[i] * vecA[i];
    magB += vecB[i] * vecB[i];
  }
  const mag = Math.sqrt(magA) * Math.sqrt(magB);
  return mag === 0 ? 0 : dot / mag;
}

function bagOfWordsEmbedding(text) {
  const stopWords = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'be', 'to', 'of', 'and', 'in', 'it', 'for', 'on', 'with']);
  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 1 && !stopWords.has(w));
  const freq = {};
  for (const w of words) freq[w] = (freq[w] || 0) + 1;
  const vocab = Object.keys(freq).sort();
  const vec = new Array(256).fill(0);
  for (let i = 0; i < vocab.length && i < 256; i++) vec[i] = freq[vocab[i]];
  const mag = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
  return vec.map(v => v / mag);
}
