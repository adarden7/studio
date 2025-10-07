
'use client';

import type { RawVideo, AnalysisResult } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { useCollection } from '@/firebase';
import { useMemoFirebase } from '@/firebase/provider';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { useFirestore } from '@/firebase/provider';
import { Skeleton } from '../ui/skeleton';
import { useMemo } from 'react';
import { Badge } from '../ui/badge';

type CombinedData = RawVideo & Partial<AnalysisResult>;

export function PersistedDataViewer() {
  const firestore = useFirestore();

  const rawVideosQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'raw_videos'), orderBy('uploadDate', 'desc'), limit(50));
  }, [firestore]);

  const analyzedVideosQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'analyzed_videos'), limit(100)); // Fetch more to ensure we have matches
  }, [firestore]);

  const { data: rawVideos, isLoading: isLoadingRaw } = useCollection<RawVideo>(rawVideosQuery);
  const { data: analyzedVideos, isLoading: isLoadingAnalyzed } = useCollection<AnalysisResult>(analyzedVideosQuery);

  const combinedData = useMemo(() => {
    if (!rawVideos || !analyzedVideos) return null;
    
    const analyzedMap = new Map<string, AnalysisResult>(analyzedVideos.map(a => [a.videoId, a]));
    
    return rawVideos.map(raw => ({
        ...raw,
        ...(analyzedMap.get(raw.id) || {}),
    }));

  }, [rawVideos, analyzedVideos]);

  const isLoading = isLoadingRaw || isLoadingAnalyzed;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Persisted Data Viewer (from Firestore)</CardTitle>
        <CardDescription>
          This table shows the combined raw scraped data and AI analysis results as they are stored in the database.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border h-[500px] overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 bg-card">
              <TableRow>
                <TableHead>Video Title</TableHead>
                <TableHead>Upload Date</TableHead>
                <TableHead>Views</TableHead>
                <TableHead>Sermon Theme</TableHead>
                <TableHead className="text-center">Songs</TableHead>
                <TableHead className="text-center">Segments</TableHead>
                <TableHead className="text-center">Coherence</TableHead>
                <TableHead>Alignment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 7 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                  </TableRow>
                ))
              ) : combinedData && combinedData.length > 0 ? (
                combinedData.map(item => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium max-w-xs truncate" title={item.title}>
                        {item.title}
                        <p className="font-mono text-xs text-muted-foreground">{item.id}</p>
                    </TableCell>
                    <TableCell>{format(new Date(item.uploadDate), 'PPP')}</TableCell>
                    <TableCell>{(item.viewCount || 0).toLocaleString()}</TableCell>
                    <TableCell>{item.thematicConsistency ?? 'N/A'}</TableCell>
                    <TableCell className="text-center">{item.keySongHymnList?.length ?? 'N/A'}</TableCell>
                    <TableCell className="text-center">{item.segments?.length ?? 'N/A'}</TableCell>
                    <TableCell className="text-center">
                        {typeof item.coherenceScore === 'number' ? `${item.coherenceScore}%` : 'N/A'}
                    </TableCell>
                    <TableCell>
                         {item.alignmentRating ? <Badge variant={item.alignmentRating === 'High' ? 'secondary' : item.alignmentRating === 'Medium' ? 'outline' : 'destructive'}>{item.alignmentRating}</Badge> : 'N/A'}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center">
                    No persisted data found in the database.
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
