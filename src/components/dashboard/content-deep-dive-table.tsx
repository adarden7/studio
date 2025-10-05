'use client';

import { useState, useMemo, type ReactNode } from 'react';
import type { AnalyzedVideo } from '@/lib/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowUpDown, Link } from 'lucide-react';
import Image from 'next/image';

type SortableKey = 'channel.name' | 'title' | 'thematicConsistency' | 'estimatedNumberOfSongs';

export function ContentDeepDiveTable({ data }: { data: AnalyzedVideo[] }) {
  const [sortConfig, setSortConfig] = useState<{ key: SortableKey; direction: 'asc' | 'desc' } | null>({ key: 'channel.name', direction: 'asc' });

  const sortedData = useMemo(() => {
    let sortableItems = [...data];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        const key = sortConfig.key;
        const aValue = key.includes('.') ? a.channel.name : a[key as keyof AnalyzedVideo];
        const bValue = key.includes('.') ? b.channel.name : b[key as keyof AnalyzedVideo];

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [data, sortConfig]);

  const requestSort = (key: SortableKey) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const SortableHeader = ({ sortKey, children }: { sortKey: SortableKey, children: ReactNode }) => (
    <TableHead>
      <Button variant="ghost" onClick={() => requestSort(sortKey)} className="-ml-4">
        {children}
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    </TableHead>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Content Deep Dive</CardTitle>
        <CardDescription>Last 10 services from all channels. Click headers to sort.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <SortableHeader sortKey="channel.name">Channel</SortableHeader>
                <TableHead>Website</TableHead>
                <SortableHeader sortKey="title">Service Title</SortableHeader>
                <SortableHeader sortKey="thematicConsistency">Theme</SortableHeader>
                <SortableHeader sortKey="estimatedNumberOfSongs"># of Songs</SortableHeader>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedData.map((video) => (
                <TableRow key={video.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Image
                        src={video.channel.avatarUrl}
                        alt={`${video.channel.name} avatar`}
                        width={40}
                        height={40}
                        className="rounded-full"
                      />
                      <span className="font-medium">{video.channel.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {video.channel.websiteUrl ? (
                      <a href={video.channel.websiteUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:underline">
                        <Link className="h-4 w-4" />
                        Visit
                      </a>
                    ) : (
                      <span className="text-muted-foreground">N/A</span>
                    )}
                  </TableCell>
                  <TableCell>{video.title}</TableCell>
                  <TableCell>{video.thematicConsistency}</TableCell>
                  <TableCell className="text-center">{video.estimatedNumberOfSongs}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
