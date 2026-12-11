import { useState } from 'react';

export function usePasswordVisibility(): { isVisible: boolean; toggle: () => void } {
  const [isVisible, setIsVisible] = useState(false);

  return { isVisible, toggle: () => setIsVisible((current) => !current) };
}
