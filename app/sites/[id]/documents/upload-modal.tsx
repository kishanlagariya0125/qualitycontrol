'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { createDocumentAction } from '@/app/actions/reports';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';

export function DocumentUploadModal({ siteId }: { siteId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>
        <Button size="sm" className="bg-blue-700 hover:bg-blue-800 text-white text-xs">
          <Upload className="h-4 w-4 mr-1.5" /> Upload Document
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-sm font-bold">Upload Technical Document</DialogTitle>
        </DialogHeader>
        <form
          action={async (fd) => {
            const res = await createDocumentAction(siteId, undefined, null, fd);
            if (res?.error) toast.error(res.error);
            else { toast.success('Document uploaded.'); setOpen(false); }
          }}
          className="space-y-3 text-xs"
        >
          <div className="space-y-1">
            <Label htmlFor="title">Document Title *</Label>
            <Input id="title" name="title" required placeholder="e.g. Sanctioned Structural Drawing" className="text-xs" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="docType">Document Type</Label>
            <select id="docType" name="docType" className="w-full border rounded p-1.5 text-xs bg-slate-50">
              <option value="TECHNICAL">Technical Drawing / Specification</option>
              <option value="TEST_REPORT">Laboratory Test Report</option>
              <option value="INSPECTION_REPORT">Inspection Report</option>
              <option value="OTHER">Other Technical Document</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="file">Select File</Label>
            <Input id="file" name="file" type="file" className="text-xs" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" rows={2} className="text-xs" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" className="bg-blue-700 text-white">Save Document</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
