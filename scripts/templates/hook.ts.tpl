import { useState } from 'react';

interface Options {
  initialValue: string;
}

export function __NAME__({ initialValue }: Options) {
  const [value, setValue] = useState(initialValue);
  return { value, setValue };
}
