export function chunkText(text: string): string[] {
  const MAX_CHARS = 3500;

  // remove extra whitespace
  const cleanText = text.replace(/\s+/g, ' ').trim();

  const sentences = cleanText.split('. ');
  const chunks: string[] = [];

  let currentChunk = '';

  for (const sentence of sentences) {
    if ((currentChunk + sentence).length > MAX_CHARS) {
      chunks.push(currentChunk);
      currentChunk = sentence;
    } else {
      currentChunk += sentence + '. ';
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk);
  }

  return chunks;
}
