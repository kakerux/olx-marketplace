// FrontEnd/src/utils/useDismiss.js
// Closes a popup when you click outside it or press Escape.
//   useDismiss(ref, isOpen, closeFunction)

import { useEffect } from 'react';

export default function useDismiss(ref, open, onClose) {
  useEffect(() => {
    if (!open) return undefined;

    const onMouseDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, ref, onClose]);
}