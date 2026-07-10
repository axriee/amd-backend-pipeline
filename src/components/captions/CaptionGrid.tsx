import React from 'react';
import { CaptionCard } from './CaptionCard';
import { CaptionResults } from '../../types';

interface CaptionGridProps {
  captions: CaptionResults;
  onUpdateCaption: (styleKey: string, newText: string) => void;
  onRegenerateCaption?: (styleKey: string) => void;
}

export function CaptionGrid({ captions, onUpdateCaption, onRegenerateCaption }: CaptionGridProps) {
  const mappings = [
    { key: 'formal', title: 'Formal' },
    { key: 'sarcastic', title: 'Sarcastic' },
    { key: 'humorous_tech', title: 'Humorous-Tech' },
    { key: 'humorous_non_tech', title: 'Humorous-Non-Tech' },
  ];

  return (
    <div className="w-full mt-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {mappings.map(({ key, title }) => (
          <CaptionCard
            key={key}
            styleKey={key}
            title={title}
            content={captions[key] || ''}
            onUpdate={onUpdateCaption}
            onRegenerate={onRegenerateCaption}
          />
        ))}
      </div>
    </div>
  );
}
