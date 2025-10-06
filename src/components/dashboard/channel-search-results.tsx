'use client';

import type { Channel } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import Image from 'next/image';

type ChannelSearchResultsProps = {
  isLoading: boolean;
  results: Channel[];
  onSelect: (channel: Channel) => void;
};

export function ChannelSearchResults({ isLoading, results, onSelect }: ChannelSearchResultsProps) {
  if (isLoading) {
    return (
      <div className="absolute z-10 w-full mt-1 bg-card border rounded-md shadow-lg p-4 flex items-center justify-center">
        <Loader2 className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (results.length === 0) {
    return null;
  }

  return (
    <div className="absolute z-10 w-full mt-1 bg-card border rounded-md shadow-lg max-h-60 overflow-y-auto">
      {results.map(channel => (
        <button
          key={channel.id}
          type="button"
          onClick={() => onSelect(channel)}
          className="w-full text-left flex items-center gap-3 p-3 hover:bg-muted"
        >
          <Image
            src={channel.avatarUrl}
            alt={channel.name}
            width={32}
            height={32}
            className="rounded-full"
          />
          <span className="text-sm font-medium">{channel.name}</span>
        </button>
      ))}
    </div>
  );
}
