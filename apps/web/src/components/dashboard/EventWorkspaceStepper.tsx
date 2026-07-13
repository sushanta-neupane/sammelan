"use client";

import { Check, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type EventWorkspaceStep = {
  id: string;
  label: string;
  description?: string;
  href?: string;
  disabled?: boolean;
  hidden?: boolean;
};

type EventWorkspaceStepperProps = {
  badge: string;
  title: string;
  description: string;
  steps: EventWorkspaceStep[];
  className?: string;
  activeStepId?: string;
};

export default function EventWorkspaceStepper({
  badge,
  title,
  description,
  steps,
  className,
  activeStepId,
}: EventWorkspaceStepperProps) {
  const pathname = usePathname();
  const visibleSteps = steps.filter((step) => !step.hidden);

  return (
    <aside
      className={cn(
        "w-full self-start lg:sticky lg:top-24 lg:w-[320px]",
        className,
      )}
    >
      <Card>
        <CardContent className="p-5">
          <div className="pb-4">
            <Badge variant="secondary" className="rounded-full">
              {badge}
            </Badge>
            <h2 className="mt-3 text-xl font-display font-bold tracking-tight text-foreground">
              {title}
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          </div>

          <nav className="space-y-1">
            {visibleSteps.map((step, index) => {
              const isActive = activeStepId
                ? activeStepId === step.id
                : step.href &&
                  (pathname === step.href ||
                    (!step.href.startsWith("#") &&
                      pathname.startsWith(`${step.href}/`)));
              const isCompleted = Boolean(
                !activeStepId &&
                  step.href &&
                  pathname !== step.href &&
                  pathname.startsWith(step.href),
              );
              const isDisabled = !step.href || step.disabled;
              const itemClassName = cn(
                "flex items-start gap-3 rounded-xl px-3 py-2 transition-colors",
                isActive
                  ? "bg-primary/10 text-foreground"
                  : isDisabled
                    ? "cursor-not-allowed opacity-60"
                    : "text-slate-700 hover:bg-muted/60 hover:text-foreground",
              );
              const content = (
                <>
                  <span
                    className={cn(
                      "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : isCompleted
                          ? "bg-muted text-foreground"
                          : "bg-muted text-muted-foreground",
                    )}
                  >
                    {isDisabled ? (
                      <LockKeyhole size={14} />
                    ) : isCompleted ? (
                      <Check size={15} />
                    ) : (
                      index + 1
                    )}
                  </span>

                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">
                      {step.label}
                    </span>
                    {step.description ? (
                      <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                        {step.description}
                      </span>
                    ) : null}
                  </span>
                </>
              );

              return isDisabled ? (
                <div key={step.id} className={itemClassName}>
                  {content}
                </div>
              ) : (
                <Link
                  key={step.id}
                  href={step.href ?? "#"}
                  className={itemClassName}
                >
                  {content}
                </Link>
              );
            })}
          </nav>
        </CardContent>
      </Card>
    </aside>
  );
}
