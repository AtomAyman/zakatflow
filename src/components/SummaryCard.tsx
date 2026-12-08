'use client';

import { type ReactNode } from 'react';
import { type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface SummaryCardProps {
    title: string;
    value: string;
    subtitle?: string;
    icon: LucideIcon;
    trend?: 'up' | 'down' | 'neutral';
    accent?: 'emerald' | 'amber' | 'blue' | 'purple' | 'red';
    children?: ReactNode;
}

const accentColors = {
    emerald: {
        icon: 'bg-primary/10 text-primary',
        text: 'text-primary',
    },
    amber: {
        icon: 'bg-warning/10 text-warning',
        text: 'text-warning',
    },
    blue: {
        icon: 'bg-chart-3/10 text-chart-3',
        text: 'text-chart-3',
    },
    purple: {
        icon: 'bg-chart-5/10 text-chart-5',
        text: 'text-chart-5',
    },
    red: {
        icon: 'bg-destructive/10 text-destructive',
        text: 'text-destructive',
    },
};

export default function SummaryCard({
    title,
    value,
    subtitle,
    icon: Icon,
    accent = 'emerald',
    children,
}: SummaryCardProps) {
    const colors = accentColors[accent];

    return (
        <Card className="overflow-hidden transition-all duration-300 hover:shadow-md">
            <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors.icon}`}>
                        <Icon size={20} className="stroke-[2.5]" />
                    </div>
                </div>

                <p className="text-sm font-medium text-muted-foreground tracking-wide mb-1">
                    {title}
                </p>
                <p className="text-3xl font-bold tracking-tight text-foreground">{value}</p>
                {subtitle && (
                    <p className={`text-sm mt-1 font-medium ${colors.text}`}>{subtitle}</p>
                )}
                {children}
            </CardContent>
        </Card>
    );
}
