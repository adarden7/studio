
'use client';

import type { RawVideo } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { useCollection } from '@/firebase';
import { useMemoFirebase } from '@/firebase/provider';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { useFirestore } from '@/firebase/provider';
import { Skeleton } from '../ui/skeleton';
import { parse as parseDuration } from 'tinyduration';

const formatVideoDuration = (duration?: string) => {
  if (!duration) return 'N/A';
  try {
    const d = parseDuration(duration);
    const parts: string[] = [];
    if (d.hours) parts.push(`${d.hours}h`);
    if (d.minutes) parts.push(`${d.minutes}m`);
    if (d.seconds) parts.push(`${d.seconds}s`);
    return parts.join(' ');
  } catch (e) {
    return 'Invalid';
  }
};

export function RawDataViewer() {
  const firestore = useFirestore();

  const videosQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'raw_videos'), orderBy('uploadDate', 'desc'), limit(50));
  }, [firestore]);

  const { data: videos, isLoading } = useCollection<RawVideo>(videosQuery);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Raw Scraped Data (from Firestore)</CardTitle>
        <CardDescription>
          This table shows the raw, unprocessed video data as it is saved in the database.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border h-96 overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Video Title</TableHead>
                <TableHead>Upload Date</TableHead>
                <TableHead>Views</TableHead>
                <TableHead>Comments</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Video ID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  </TableRow>
                ))
              ) : videos && videos.length > 0 ? (
                videos.map(video => (
                  <TableRow key={video.id}>
                    <TableCell className="font-medium max-w-xs truncate">{video.title}</TableCell>
                    <TableCell>{format(new Date(video.uploadDate), 'PPP')}</TableCell>
                    <TableCell>{(video.viewCount || 0).toLocaleString()}</TableCell>
                    <TableCell>{(video.commentCount || 0).toLocaleString()}</TableCell>
                    <TableCell>{formatVideoDuration(video.duration)}</TableCell>
                    <TableCell className="font-mono text-xs">{video.id}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No raw video data found in the database.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
