import type jsPDF from 'jspdf';

const CJK_FONT_URL = '/fonts/NotoSansSC-Regular.ttf';
export const CJK_FONT_NAME = 'NotoSansSC';

let cachedBase64: string | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 0x8000) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 0x8000)));
  }
  return btoa(chunks.join(''));
}

async function loadFont(): Promise<string> {
  if (cachedBase64) return cachedBase64;
  const res = await fetch(CJK_FONT_URL);
  if (!res.ok) throw new Error(`Failed to load CJK font: ${res.status}`);
  cachedBase64 = arrayBufferToBase64(await res.arrayBuffer());
  return cachedBase64;
}

export function isCjkLanguage(lang: string): boolean {
  return lang === 'ja' || lang === 'zh';
}

export async function registerCjkFont(doc: jsPDF): Promise<void> {
  const base64 = await loadFont();
  doc.addFileToVFS('NotoSansSC-Regular.ttf', base64);
  doc.addFont('NotoSansSC-Regular.ttf', CJK_FONT_NAME, 'normal');
}
