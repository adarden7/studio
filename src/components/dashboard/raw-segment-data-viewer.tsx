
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
        <CardTitle>(Audit) Raw Segment Data</CardTitle>
        <CardDescription>
          This component shows the raw count of segments found for each service before they are rendered in other components. Use this to verify if the AI analysis is successfully extracting segments.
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
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length > 0 ? (
                data.map(video => (
                  <TableRow key={video.id}>
                    <TableCell className="font-medium">{video.title}</TableCell>
                    <TableCell>{format(new Date(video.uploadDate), 'PPP')}</TableCell>
                    <TableCell className="text-center">
                        <Badge variant={ (video.segments?.length ?? 0) > 0 ? 'secondary' : 'destructive'}>
                            {video.segments?.length ?? 0}
                        </Badge>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="h-24 text-center">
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
