import JSZip from 'jszip';

export interface BookChunk {
  id: string;
  text: string;
  wordCount: number;
}

export async function parseEpub(file: File): Promise<BookChunk[]> {
  const zip = new JSZip();
  const loadedZip = await zip.loadAsync(file);

  // 1. Find the OPF file
  const containerXmlFile = loadedZip.file('META-INF/container.xml');
  if (!containerXmlFile) throw new Error('Invalid EPUB: Missing container.xml');
  const containerXml = await containerXmlFile.async('text');
  
  const parser = new DOMParser();
  const containerDoc = parser.parseFromString(containerXml, 'application/xml');
  const rootfile = containerDoc.querySelector('rootfile');
  if (!rootfile) throw new Error('Invalid EPUB: Missing rootfile in container.xml');
  
  const opfPath = rootfile.getAttribute('full-path');
  if (!opfPath) throw new Error('Invalid EPUB: Missing full-path in rootfile');

  // 2. Read the OPF file
  const opfFile = loadedZip.file(opfPath);
  if (!opfFile) throw new Error('Invalid EPUB: Missing OPF file');
  const opfXml = await opfFile.async('text');
  const opfDoc = parser.parseFromString(opfXml, 'application/xml');

  // 3. Parse manifest and spine
  const manifestItems = Array.from(opfDoc.querySelectorAll('manifest > item'));
  const manifest = new Map<string, string>();
  manifestItems.forEach(item => {
    const id = item.getAttribute('id');
    const href = item.getAttribute('href');
    if (id && href) manifest.set(id, href);
  });

  const spineItems = Array.from(opfDoc.querySelectorAll('spine > itemref'));
  const spine = spineItems.map(item => item.getAttribute('idref')).filter(Boolean) as string[];

  // 4. Extract text from each chapter
  const opfDir = opfPath.includes('/') ? opfPath.substring(0, opfPath.lastIndexOf('/') + 1) : '';
  let allParagraphs: string[] = [];

  for (const idref of spine) {
    const href = manifest.get(idref);
    if (!href) continue;

    const chapterPath = opfDir + href;
    const chapterFile = loadedZip.file(chapterPath);
    if (!chapterFile) continue;

    const chapterHtml = await chapterFile.async('text');
    const chapterDoc = parser.parseFromString(chapterHtml, 'text/html');
    
    // Extract paragraphs
    const paragraphs = Array.from(chapterDoc.querySelectorAll('p, div'))
      .map(p => p.textContent?.trim() || '')
      .filter(text => text.length > 20); // Filter out very short or empty paragraphs

    allParagraphs = allParagraphs.concat(paragraphs);
  }

  // 5. Chunk into smaller pieces with strict character limits
  const chunks: BookChunk[] = [];
  
  // Combine all paragraphs into a single stream of words
  const allText = allParagraphs.join(' ');
  const words = allText.split(/\s+/).filter(w => w.length > 0);

  const MAX_CHARS = 250; // Maximum characters per screen
  const MIN_CHARS = 100; // Minimum characters per screen
  
  let currentChunkText = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const potentialText = currentChunkText ? `${currentChunkText} ${word}` : word;
    
    // If adding this word exceeds the absolute max, we MUST break now
    if (potentialText.length > MAX_CHARS) {
      chunks.push({
        id: `chunk-${chunks.length}`,
        text: currentChunkText.trim(),
        wordCount: currentChunkText.split(/\s+/).length
      });
      currentChunkText = word;
    } else {
      currentChunkText = potentialText;
      
      // If we are above the minimum threshold, look for a natural breaking point
      if (currentChunkText.length >= MIN_CHARS) {
        // Check if the word ends with punctuation that indicates a pause
        if (/[.!?]$/.test(word) || (/[.,;:]$/.test(word) && currentChunkText.length > MAX_CHARS - 30)) {
          chunks.push({
            id: `chunk-${chunks.length}`,
            text: currentChunkText.trim(),
            wordCount: currentChunkText.split(/\s+/).length
          });
          currentChunkText = '';
        }
      }
    }
  }

  // Add the last remaining chunk if it exists
  if (currentChunkText.trim()) {
    chunks.push({
      id: `chunk-${chunks.length}`,
      text: currentChunkText.trim(),
      wordCount: currentChunkText.split(/\s+/).length
    });
  }

  return chunks;
}
