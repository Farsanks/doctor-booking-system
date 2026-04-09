"use client";

import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  color?: "blue" | "violet" | "emerald" | "amber";
  index?: number;
}

const colorMap = {
  blue: "from-blue-500 to-blue-600 shadow-blue-500/25",
  violet: "from-violet-500 to-violet-600 shadow-violet-500/25",
  emerald: "from-emerald-500 to-emerald-600 shadow-emerald-500/25",
  amber: "from-amber-500 to-amber-600 shadow-amber-500/25",
};

const bgMap = {
  blue: "bg-blue-50 dark:bg-blue-950/30",
  violet: "bg-violet-50 dark:bg-violet-950/30",
  emerald: "bg-emerald-50 dark:bg-emerald-950/30",
  amber: "bg-amber-50 dark:bg-amber-950/30",
};

export function StatCard({ title, value, icon: Icon, trend, color = "blue", index = 0 }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
      className={cn("rounded-2xl border border-border p-6 shadow-sm", bgMap[color])}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight">{value}</p>
          {trend && (
            <p className="mt-1 text-xs text-muted-foreground">{trend}</p>
          )}
        </div>
        <div className={cn("flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br shadow-lg", colorMap[color])}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
    </motion.div>
  );
}
