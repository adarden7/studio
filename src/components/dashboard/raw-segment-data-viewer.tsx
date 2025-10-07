
'use client';

import type { AnalyzedVideo } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export function RawSegmentDataViewer({ data }: { data: AnalyzedVideo[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>(Audit) Raw AI Analysis Results</CardTitle>
        <CardDescription>
          This component shows the raw data extracted by the AI for each service before it is rendered in other components. Use this to verify the results of the analysis for each video.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Video Title</TableHead>
                <TableHead>Upload Date</TableHead>
                <TableHead className="text-center">Segments Found</TableHead>
                <TableHead className="text-center">Songs Found</TableHead>
                <TableHead>Sermon Theme</TableHead>
                <TableHead className="text-center">Coherence</TableHead>
                <TableHead>Value Alignment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length > 0 ? (
                data.map(video => (
                  <TableRow key={video.id}>
                    <TableCell className="font-medium max-w-xs truncate">{video.title}</TableCell>
                    <TableCell>{format(new Date(video.uploadDate), 'PPP')}</TableCell>
                    <TableCell className="text-center">
                        <Badge variant={ (video.segments?.length ?? 0) > 0 ? 'secondary' : 'destructive'}>
                            {video.segments?.length ?? 0}
                        </Badge>
                    </TableCell>
                     <TableCell className="text-center">
                        <Badge variant={ (video.keySongHymnList?.length ?? 0) > 0 ? 'secondary' : 'destructive'}>
                            {video.keySongHymnList?.length ?? 0}
                        </Badge>
                    </TableCell>
                    <TableCell>{video.thematicConsistency}</TableCell>
                    <TableCell className="text-center">
                        <Badge variant={video.coherenceScore > 75 ? 'secondary' : 'outline'}>
                            {video.coherenceScore}%
                        </Badge>
                    </TableCell>
                    <TableCell>
                        <Badge 
                            variant={video.alignmentRating === 'High' ? 'secondary' : video.alignmentRating === 'Medium' ? 'outline' : 'destructive'}
                        >
                            {video.alignmentRating}
                        </Badge>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    No data available.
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
