'use client';

import { Download } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useWindowSize } from 'usehooks-ts';

import { ModelSelector } from '@/components/custom/model-selector';
import { PersonaSelector } from '@/components/custom/persona-selector';
import { SidebarToggle } from '@/components/custom/sidebar-toggle';
import { WorkspaceSettingsSheet } from '@/components/custom/workspace-settings-sheet';
import { Button } from '@/components/ui/button';
import { BetterTooltip } from '@/components/ui/tooltip';

import { PlusIcon } from './icons';
import { useSidebar } from '../ui/sidebar';

export function ChatHeader({
  selectedModelId,
  selectedPersonaId,
  customInstructions,
  onSaveCustomInstructions,
  onExportMarkdown,
  hasMessages,
}: {
  selectedModelId: string;
  selectedPersonaId: string;
  customInstructions: string;
  onSaveCustomInstructions: (value: string) => void;
  onExportMarkdown?: () => void;
  hasMessages?: boolean;
}) {
  const router = useRouter();
  const { open } = useSidebar();

  const { width: windowWidth } = useWindowSize();

  return (
    <header className="flex sticky top-0 bg-background py-1.5 items-center px-2 md:px-3 gap-2 border-b border-border/40 z-10">
      <SidebarToggle />
      {(!open || windowWidth < 768) && (
        <BetterTooltip content="New Chat">
          <Button
            variant="outline"
            className="order-2 md:order-1 md:px-2 px-2 md:h-fit ml-auto md:ml-0"
            onClick={() => {
              router.push('/');
              router.refresh();
            }}
          >
            <PlusIcon />
            <span className="md:sr-only">New Chat</span>
          </Button>
        </BetterTooltip>
      )}
      <ModelSelector
        selectedModelId={selectedModelId}
        className="order-1 md:order-2"
      />
      <PersonaSelector
        selectedPersonaId={selectedPersonaId}
        className="order-2 md:order-3"
      />
      <div className="order-4 ml-auto flex items-center gap-2">
        {hasMessages && onExportMarkdown && (
          <BetterTooltip content="Export Chat to Markdown">
            <Button
              variant="outline"
              onClick={onExportMarkdown}
              className="gap-1.5 px-2.5 h-fit md:h-[34px]"
            >
              <Download className="size-3.5" />
              <span className="hidden md:inline text-xs">Export MD</span>
            </Button>
          </BetterTooltip>
        )}
        <WorkspaceSettingsSheet
          customInstructions={customInstructions}
          onSaveCustomInstructions={onSaveCustomInstructions}
        />
      </div>
    </header>
  );
}
