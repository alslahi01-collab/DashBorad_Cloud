import React from 'react';
import { assetUrl } from '../utils/assetUrl';

interface IconAssetProps {
  name: string;
  alt?: string;
  className?: string;
}

export const IconAsset: React.FC<IconAssetProps> = ({ name, alt = '', className = 'w-5 h-5' }) => {
  return (
    <img
      src={assetUrl(`icons/${name}`)}
      alt={alt}
      className={`shrink-0 select-none object-contain ${className}`}
      draggable={false}
    />
  );
};
