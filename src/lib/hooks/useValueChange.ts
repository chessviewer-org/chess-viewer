import { useState } from 'react';

export function useValueChange<T>(value: T, onChange: () => void): void {
  const [seen, setSeen] = useState(value);
  if (!Object.is(seen, value)) {
    setSeen(value);
    onChange();
  }
}
