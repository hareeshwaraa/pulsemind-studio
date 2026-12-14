'use client';

import {
  BookOpen,
  Bot,
  Code2,
  PenTool,
} from 'lucide-react';
import { startTransition, useMemo, useOptimistic, useState } from 'react';

import { Persona, personas } from '@/ai/personas';
import { savePersonaId } from '@/app/(chat)/actions';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

import { CheckCirclFillIcon, ChevronDownIcon } from './icons';

function PersonaIcon({ id }: { id: Persona['id'] }) {
  switch (id) {
    case 'coder':
      return <Code2 className="size-3.5 text-emerald-500" />;
    case 'researcher':
      return <BookOpen className="size-3.5 text-sky-500" />;
    case 'writer':
      return <PenTool className="size-3.5 text-violet-500" />;
    default:
      return <Bot className="size-3.5 text-amber-500" />;
  }
}

export function PersonaSelector({
  selectedPersonaId,
  className,
}: {
  selectedPersonaId: string;
} & React.ComponentProps<typeof Button>) {
  const [open, setOpen] = useState(false);
  const [optimisticPersonaId, setOptimisticPersonaId] =
    useOptimistic(selectedPersonaId);

  const activePersona = useMemo(
    () =>
      personas.find((p) => p.id === optimisticPersonaId) || personas[0],
    [optimisticPersonaId]
  );

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        asChild
        className={cn(
          'w-fit data-[state=open]:bg-accent data-[state=open]:text-accent-foreground',
          className
        )}
      >
        <Button variant="outline" className="gap-1.5 md:px-2.5 md:h-[34px]">
          <PersonaIcon id={activePersona.id} />
          <span className="hidden sm:inline">{activePersona.label}</span>
          <ChevronDownIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-[290px]">
        {personas.map((persona) => (
          <DropdownMenuItem
            key={persona.id}
            onSelect={() => {
              setOpen(false);
              startTransition(() => {
                setOptimisticPersonaId(persona.id);
                savePersonaId(persona.id);
              });
            }}
            className="gap-3 group/item flex flex-row justify-between items-center cursor-pointer"
            data-active={persona.id === optimisticPersonaId}
          >
            <div className="flex flex-col gap-0.5 items-start">
              <div className="flex items-center gap-1.5 font-medium">
                <PersonaIcon id={persona.id} />
                <span>{persona.label}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                  {persona.tagline}
                </span>
              </div>
              <div className="text-xs text-muted-foreground">
                {persona.description}
              </div>
            </div>
            <div className="text-primary opacity-0 group-data-[active=true]/item:opacity-100">
              <CheckCirclFillIcon />
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
