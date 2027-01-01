// expo-symbols picks the 'web' name in a browser; the app only lists Android and iPhone names.
import { SymbolView as Symbols, type SymbolViewProps } from 'expo-symbols';

export function SymbolView({ name, ...props }: SymbolViewProps) {
  const names = name as { android: string };
  return <Symbols {...props} name={{ ...names, web: names.android } as SymbolViewProps['name']} />;
}
