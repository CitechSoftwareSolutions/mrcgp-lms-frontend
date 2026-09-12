import React from "react";
import { BatchStatus, AccessStatus, BatchType } from "../../types/batch.types";
import { CourseStatus } from "../../types/course.types";

export interface BadgeProps {
  children: React.ReactNode;
  variant?: "success" | "warning" | "neutral" | "info" | "danger" | "purple";
  size?: "sm" | "md";
  className?: string;
  dot?: boolean;
}

export function Badge({
  children,
  variant = "neutral",
  size = "md",
  className = "",
  dot = false,
}: BadgeProps) {
  const variantStyles = {
    success: "bg-emerald-50 text-emerald-700 border-emerald-200/80 font-medium",
    warning: "bg-amber-50 text-amber-800 border-amber-200/80 font-medium",
    neutral: "bg-slate-100 text-slate-600 border-slate-200/90 font-medium",
    info: "bg-sky-50 text-sky-700 border-sky-200/80 font-medium",
    danger: "bg-rose-50 text-rose-700 border-rose-200/80 font-medium",
    purple: "bg-purple-50 text-purple-700 border-purple-200/80 font-medium",
  };

  const dotColors = {
    success: "bg-emerald-500",
    warning: "bg-amber-500",
    neutral: "bg-slate-400",
    info: "bg-sky-500",
    danger: "bg-rose-500",
    purple: "bg-purple-500",
  };

  const sizeStyles = {
    sm: "text-[11px] px-1.5 py-0.5 rounded",
    md: "text-xs px-2 py-0.5 rounded-md",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 border tracking-tight shrink-0 select-none ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[variant]}`} />}
      {children}
    </span>
  );
}

export function BatchStatusBadge({ status }: { status: BatchStatus }) {
  switch (status) {
    case "ACTIVE":
      return (
        <Badge variant="success" dot>
          Active
        </Badge>
      );
    case "INACTIVE":
      return (
        <Badge variant="neutral" dot>
          Inactive
        </Badge>
      );
    case "COMPLETED":
      return (
        <Badge variant="info" dot>
          Completed
        </Badge>
      );
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}

export function AccessStatusBadge({ status }: { status: AccessStatus }) {
  switch (status) {
    case "OPEN":
      return (
        <Badge variant="success" size="sm">
          Open
        </Badge>
      );
    case "CLOSED":
      return (
        <Badge variant="warning" size="sm">
          Closed
        </Badge>
      );
    default:
      return (
        <Badge variant="neutral" size="sm">
          {status}
        </Badge>
      );
  }
}

export function BatchTypeBadge({ batchType }: { batchType: BatchType | null | undefined }) {
  switch (batchType) {
    case "CORE_THEORY":
      return (
        <Badge variant="purple" size="sm">
          Core Theory
        </Badge>
      );
    case "RAPID_REVISION":
      return (
        <Badge variant="info" size="sm">
          Rapid Revision
        </Badge>
      );
    default:
      return (
        <Badge variant="neutral" size="sm">
          Unclassified
        </Badge>
      );
  }
}

export function CourseStatusBadge({ status }: { status: CourseStatus }) {
  switch (status) {
    case "ACTIVE":
      return (
        <Badge variant="success" dot>
          Active
        </Badge>
      );
    case "INACTIVE":
      return (
        <Badge variant="neutral" dot>
          Inactive
        </Badge>
      );
    case "DRAFT":
      return (
        <Badge variant="warning" dot>
          Draft
        </Badge>
      );
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}
