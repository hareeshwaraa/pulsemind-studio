import { motion } from 'framer-motion';
import { Bot, Calculator, FileText, Globe } from 'lucide-react';

export const Overview = () => {
  const highlights = [
    {
      icon: Bot,
      title: 'Multi-Persona Modes',
      description:
        'Switch between Copilot, Code Architect, Research Analyst, and Editorial Studio.',
    },
    {
      icon: FileText,
      title: 'Live Canvas Studio',
      description:
        'Draft, edit, diff, and refine long-form code or documents side-by-side.',
    },
    {
      icon: Globe,
      title: 'Web Reader & Weather',
      description:
        'Summarize public web articles and fetch live forecasts inside chat.',
    },
    {
      icon: Calculator,
      title: 'Deterministic Math',
      description:
        'Verify formulas accurately with the built-in expression evaluator.',
    },
  ];

  return (
    <motion.div
      key="overview"
      className="max-w-3xl mx-auto md:mt-16 px-4"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ delay: 0.25 }}
    >
      <div className="rounded-2xl border bg-card/50 p-6 flex flex-col gap-6 text-center">
        <div className="flex flex-col gap-2">
          <span className="mx-auto text-xs font-medium px-2.5 py-1 rounded-full bg-primary/10 text-primary w-fit">
            PulseMind AI Workspace
          </span>
          <h1 className="text-2xl font-semibold tracking-tight">
            Research, Write &amp; Build Faster
          </h1>
          <p className="text-sm text-muted-foreground max-w-xl mx-auto">
            A Supabase-backed AI workspace featuring persona switching, custom
            system instructions, side-by-side Canvas editing, live web &amp;
            math tools, and Markdown exports.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border bg-background p-3.5 flex flex-col gap-1.5"
              >
                <div className="flex items-center gap-2 font-medium text-sm">
                  <Icon className="size-4 text-primary" />
                  <span>{item.title}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};
