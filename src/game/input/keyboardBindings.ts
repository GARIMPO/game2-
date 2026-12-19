export type DigitalAction = 'left' | 'right' | 'up' | 'down' | 'jump' | 'sprint';

const KEY_TO_ACTION: Record<string, DigitalAction> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'jump',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
};

export function mapKeyCodeToAction(code: string): DigitalAction | null {
  return KEY_TO_ACTION[code] ?? null;
}

export function isPreventDefaultKey(code: string): boolean {
  return (
    code === 'ArrowLeft' ||
    code === 'ArrowRight' ||
    code === 'ArrowUp' ||
    code === 'ArrowDown' ||
    code === 'Space'
  );
}
