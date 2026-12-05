import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full font-mono text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 transition-colors',
  {
    variants: {
      variant: {
        lavender: 'bg-[#c5c4ff]/15 text-[#c5c4ff] border border-[#c5c4ff]/35',
        mint: 'bg-[#8fd65b]/15 text-[#8fd65b] border border-[#8fd65b]/35',
        amber: 'bg-[#f3b54a]/15 text-[#f3b54a] border border-[#f3b54a]/40',
        coral: 'bg-[#ff6b4a]/15 text-[#ff6b4a] border border-[#ff6b4a]/35',
        outline: 'border border-white/30 bg-[#141419]/70 text-[#f4f4f8]',
      },
    },
    defaultVariants: {
      variant: 'outline',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
