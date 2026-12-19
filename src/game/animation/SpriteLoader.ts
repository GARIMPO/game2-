import type { SpriteFrameMeta } from '../types';

/**
 * Carregador assíncrono de sprites PNG de Marcos com cache por URL.
 */
export class SpriteLoader {
  private images = new Map<string, HTMLImageElement>();
  private ready = new Set<string>();

  public async preload(frames: SpriteFrameMeta[]): Promise<void> {
    const uniqueSrcs = new Set<string>();
    for (const frame of frames) {
      if (!this.images.has(frame.src)) {
        uniqueSrcs.add(frame.src);
      }
    }

    const tasks = Array.from(uniqueSrcs).map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => {
            this.ready.add(src);
            resolve();
          };
          img.onerror = () => {
            resolve();
          };
          img.src = src;
          this.images.set(src, img);
        }),
    );

    await Promise.all(tasks);
  }

  public getImage(src: string): HTMLImageElement | null {
    if (!this.ready.has(src)) return null;
    return this.images.get(src) ?? null;
  }
}
