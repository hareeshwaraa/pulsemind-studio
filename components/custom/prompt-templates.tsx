'use client';

import { Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { BetterTooltip } from '@/components/ui/tooltip';

const PROMPT_TEMPLATES = [
  {
    title: 'Architecture Spec (Canvas)',
    description: 'Create a structured technical design doc in Canvas',
    prompt:
      'Create a Canvas document outlining a scalable architecture, database schema, and API endpoints for: ',
  },
  {
    title: 'Code Review & Edge Cases',
    description: 'Audit snippet for bugs, security risks, and complexity',
    prompt:
      'Review the following code for security vulnerabilities, race conditions, edge cases, and refactoring improvements:\n\n',
  },
  {
    title: 'Web Article Brief',
    description: 'Fetch and summarize a public URL into key takeaways',
    prompt:
      'Fetch and summarize the key insights, claims, and action items from this URL: ',
  },
  {
    title: 'SQL Query & Index Plan',
    description: 'Design PostgreSQL / Supabase tables with RLS policies',
    prompt:
      'Write a PostgreSQL migration with tables, indexes, and Supabase Row Level Security (RLS) policies for: ',
  },
  {
    title: 'Quantitative Calculation',
    description: 'Run exact math via the evaluateMath tool',
    prompt:
      'Use evaluateMath to calculate and break down the following metrics step by step: ',
  },
];

export function PromptTemplates({
  onSelectTemplate,
  disabled,
}: {
  onSelectTemplate: (prompt: string) => void;
  disabled?: boolean;
}) {
  return (
    <DropdownMenu>
      <BetterTooltip content="Prompt Templates">
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            className="rounded-full p-1.5 h-fit absolute bottom-2 right-20 m-0.5 dark:border-zinc-700"
          >
            <Sparkles className="size-3.5" />
            <span className="sr-only">Prompt Templates</span>
          </Button>
        </DropdownMenuTrigger>
      </BetterTooltip>
      <DropdownMenuContent align="end" className="w-[300px]">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          PulseMind Prompt Library
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {PROMPT_TEMPLATES.map((tpl) => (
          <DropdownMenuItem
            key={tpl.title}
            onSelect={() => onSelectTemplate(tpl.prompt)}
            className="flex flex-col items-start gap-0.5 cursor-pointer py-2"
          >
            <span className="font-medium text-sm">{tpl.title}</span>
            <span className="text-xs text-muted-foreground">
              {tpl.description}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
