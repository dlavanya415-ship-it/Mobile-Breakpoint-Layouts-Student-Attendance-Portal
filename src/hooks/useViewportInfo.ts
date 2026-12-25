import { useEffect, useState } from 'react';

export interface ViewportInfo {
  readonly columnsLabel: string;
  readonly breakpointLabel: string;
  readonly pointerMode: 'fine-hover' | 'coarse-touch';
}

function readViewportInfo(): ViewportInfo {
  if (typeof window === 'undefined') {
    return {
      columnsLabel: '1-col',
      breakpointLabel: '<640px',
      pointerMode: 'fine-hover',
    };
  }

  const width = window.innerWidth;
  let columnsLabel = '1-col';
  let breakpointLabel = '<640px';
  if (width >= 1280) {
    columnsLabel = '4-col';
    breakpointLabel = '≥1280px';
  } else if (width >= 1024) {
    columnsLabel = '3-col';
    breakpointLabel = '≥1024px';
  } else if (width >= 640) {
    columnsLabel = '2-col';
    breakpointLabel = '≥640px';
  }

  const isTouch =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: none) and (pointer: coarse)').matches;

  return {
    columnsLabel,
    breakpointLabel,
    pointerMode: isTouch ? 'coarse-touch' : 'fine-hover',
  };
}

export function useViewportInfo(): ViewportInfo {
  const [info, setInfo] = useState<ViewportInfo>(readViewportInfo);

  useEffect(() => {
    const update = () => setInfo(readViewportInfo());
    window.addEventListener('resize', update, { passive: true });
    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(hover: none) and (pointer: coarse)')
        : null;
    if (mq && typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
    }
    return () => {
      window.removeEventListener('resize', update);
      if (mq && typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', update);
      }
    };
  }, []);

  return info;
}
