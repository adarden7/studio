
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
                <TableHead>View Count</TableHead>
                <TableHead>Channel ID</TableHead>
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
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  </TableRow>
                ))
              ) : videos && videos.length > 0 ? (
                videos.map(video => (
                  <TableRow key={video.id}>
                    <TableCell className="font-medium max-w-xs truncate">{video.title}</TableCell>
                    <TableCell>{format(new Date(video.uploadDate), 'PPP')}</TableCell>
                    <TableCell>{video.viewCount.toLocaleString()}</TableCell>
                    <TableCell className="font-mono text-xs">{video.channelId}</TableCell>
                    <TableCell className="font-mono text-xs">{video.id}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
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
