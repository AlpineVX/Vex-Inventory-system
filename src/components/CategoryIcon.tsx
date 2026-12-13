import React from 'react';
import {
  Cpu,
  Radio as RadioIcon,
  Eye,
  Ruler,
  Compass,
  RotateCw,
  Gauge,
  Activity,
} from 'lucide-react';
import { VexCategory, classifyVexCategory } from '../types';

interface CategoryIconProps {
  category?: VexCategory | string;
  itemName?: string;
  itemId?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  category,
  itemName,
  itemId,
  size = 'md',
  className = '',
}) => {
  const resolved = classifyVexCategory(category, itemName, itemId);

  const boxSize =
    size === 'sm'
      ? 'w-6 h-6 rounded-md'
      : size === 'lg'
      ? 'w-10 h-10 rounded-xl'
      : 'w-8 h-8 rounded-lg';

  const iconSize =
    size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  let Icon = Activity;
  let accentClass = 'text-zinc-300 border-[#27272d] bg-[#09090b]';

  switch (resolved) {
    case 'Brain':
      Icon = Cpu;
      accentClass = 'text-red-400 border-red-500/30 bg-red-500/10';
      break;
    case 'Radio':
      Icon = RadioIcon;
      accentClass = 'text-amber-400 border-amber-500/30 bg-amber-500/10';
      break;
    case 'Solenoids':
      Icon = Gauge;
      accentClass = 'text-red-300 border-red-500/25 bg-[#161215]';
      break;
    case 'Inertial':
      Icon = Compass;
      accentClass = 'text-zinc-200 border-zinc-700 bg-[#141418]';
      break;
    case 'Rotational':
      Icon = RotateCw;
      accentClass = 'text-zinc-200 border-zinc-700 bg-[#141418]';
      break;
    case 'Optical':
      Icon = Eye;
      accentClass = 'text-amber-300 border-amber-500/25 bg-[#171410]';
      break;
    case 'Distance':
      Icon = Ruler;
      accentClass = 'text-zinc-200 border-zinc-700 bg-[#141418]';
      break;
    default:
      Icon = Activity;
      accentClass = 'text-zinc-300 border-[#27272d] bg-[#09090b]';
  }

  return (
    <div
      aria-hidden="true"
      className={`${boxSize} ${accentClass} border flex items-center justify-center shrink-0 ${className}`}
    >
      <Icon className={iconSize} />
    </div>
  );
};
