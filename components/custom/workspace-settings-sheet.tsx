'use client';

import { SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { BetterTooltip } from '@/components/ui/tooltip';

export function WorkspaceSettingsSheet({
  customInstructions,
  onSaveCustomInstructions,
}: {
  customInstructions: string;
  onSaveCustomInstructions: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(customInstructions);

  useEffect(() => {
    setDraft(customInstructions);
  }, [customInstructions]);

  const handleSave = () => {
    onSaveCustomInstructions(draft.trim());
    setOpen(false);
    toast.success('Workspace instructions saved');
  };

  const handleClear = () => {
    setDraft('');
    onSaveCustomInstructions('');
    setOpen(false);
    toast.success('Workspace instructions cleared');
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <BetterTooltip content="Workspace Instructions">
        <SheetTrigger asChild>
          <Button
            variant="outline"
            className="gap-1.5 px-2.5 h-fit md:h-[34px]"
          >
            <SlidersHorizontal className="size-3.5" />
            <span className="hidden lg:inline text-xs">Instructions</span>
            {customInstructions.trim().length > 0 && (
              <span className="size-1.5 rounded-full bg-emerald-500" />
            )}
          </Button>
        </SheetTrigger>
      </BetterTooltip>
      <SheetContent side="right" className="sm:max-w-md flex flex-col gap-4">
        <SheetHeader>
          <SheetTitle>PulseMind Workspace Instructions</SheetTitle>
          <SheetDescription>
            Add persistent guidelines appended to every conversation (e.g.,
            preferred tech stack, response format, or tone).
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-2 flex-1 py-2">
          <Label htmlFor="custom-instructions">Custom System Context</Label>
          <Textarea
            id="custom-instructions"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Example: Prefer TypeScript examples with strict error handling, concise bullet points, and cite assumptions clearly."
            className="min-h-[220px] resize-none"
            maxLength={1200}
          />
          <p className="text-xs text-muted-foreground text-right">
            {draft.length} / 1200 characters
          </p>
        </div>
        <SheetFooter className="gap-2">
          <Button variant="outline" onClick={handleClear}>
            Reset
          </Button>
          <Button onClick={handleSave}>Save Instructions</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
