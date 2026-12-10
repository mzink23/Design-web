import type { ReactElement } from 'react';

export default function Lanyard(props: {
  frontImage: string;
  backImage: string;
  anchor?: 'left' | 'center' | 'right';
  size?: number;
  strapLength?: number;
  measureCard?: () => { height: number; centerX: number; top: number };
}): ReactElement;
