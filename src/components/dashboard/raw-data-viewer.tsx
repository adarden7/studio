
'use client';

import type { AnalyzedVideo } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';

export function RawDataViewer({ data }: { data: AnalyzedVideo[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Raw Analysis Data</CardTitle>
        <CardDescription>
          This table shows the exact data received by the dashboard for rendering. Use this to verify if your expected services are present.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Video Title</TableHead>
                <TableHead>Upload Date</TableHead>
                <TableHead>Video ID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length > 0 ? (
                data.map(video => (
                  <TableRow key={video.id}>
                    <TableCell className="font-medium">{video.title}</TableCell>
                    <TableCell>{format(new Date(video.uploadDate), 'PPP')}</TableCell>
                    <TableCell className="font-mono text-xs">{video.id}</TableCell>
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
