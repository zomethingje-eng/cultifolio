/**
 * Reading a sync key's code with the camera (round 195; the owner's "Yes, add jsQR", 4 December 2026).
 *
 * The browser's own BarcodeDetector where it reads QR codes (Chrome on Android, Safari 17 on macOS); elsewhere (Firefox,
 * Safari on an iPhone, Chrome on a desktop) jsQR, Apache-2.0, loaded by a dynamic import only once a scan starts, so no
 * page that does not scan fetches it. Either way the reader is handed a frame and returns what it read, nothing guessed.
 */

/** A reader of one frame: the texts of the codes it found, none when it found none. */
export type FrameReader = (video: HTMLVideoElement) => Promise<string[]>;
export type ScanWay = 'detector' | 'jsqr';

type Detector = { detect(v: HTMLVideoElement): Promise<Array<{ rawValue: string }>> };
type DetectorClass = { new (o: { formats: string[] }): Detector; getSupportedFormats?: () => Promise<string[]> };

/** Whether the camera can be asked for at all: without it there is nothing to scan with, whatever reads the frames. */
export function cameraAvailable(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
}

/** The browser's own detector, when it says it reads `qr_code`; null when it has none or reads other codes only. */
export async function browserDetector(): Promise<FrameReader | null> {
  const D = (globalThis as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
  if (!D) return null;
  try {
    const formats = D.getSupportedFormats ? await D.getSupportedFormats() : ['qr_code'];
    if (!formats.includes('qr_code')) return null;
    const det = new D({ formats: ['qr_code'] });
    return async (v) => (await det.detect(v)).map((c) => c.rawValue);
  } catch {
    return null;
  }
}

/** The longest side a frame is read at: a phone's 1920 px frame read whole is slow on the main thread, and a key's code fills the frame. */
const MAX_SIDE = 640;

/** jsQR over RGBA pixels: the code's text, or null. Exported for the unit test, which hands it a drawn code. */
export async function decodePixels(data: Uint8ClampedArray, width: number, height: number): Promise<string | null> {
  const jsQR = (await import('jsqr')).default;
  return jsQR(data, width, height, { inversionAttempts: 'attemptBoth' })?.data ?? null;
}

/** A reader of frames through jsQR, the frame drawn into a canvas of at most MAX_SIDE on its longest side. */
export async function jsqrReader(): Promise<FrameReader> {
  const jsQR = (await import('jsqr')).default;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return async (v) => {
    const w0 = v.videoWidth, h0 = v.videoHeight;
    if (!ctx || !w0 || !h0) return [];
    const k = Math.min(1, MAX_SIDE / Math.max(w0, h0));
    const w = Math.round(w0 * k), h = Math.round(h0 * k);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    ctx.drawImage(v, 0, 0, w, h);
    const code = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'attemptBoth' });
    return code?.data ? [code.data] : [];
  };
}

/** The reader for this browser: its own detector where it reads QR codes, else jsQR. */
export async function frameReader(): Promise<{ way: ScanWay; read: FrameReader }> {
  const own = await browserDetector();
  return own ? { way: 'detector', read: own } : { way: 'jsqr', read: await jsqrReader() };
}
