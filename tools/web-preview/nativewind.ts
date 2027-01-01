// Browsers need a unit on corner sizes; phones do not.
import { cssInterop, vars as setVars } from 'nativewind';

export { cssInterop };
export const vars = (values: Record<string, string | number>) =>
  setVars(
    Object.fromEntries(
      Object.entries(values).map(([k, v]) => [k, k.startsWith('--radius') && typeof v === 'number' ? `${v}px` : v]),
    ),
  );
