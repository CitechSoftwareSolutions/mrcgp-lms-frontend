import React from "react";
import {
  Material,
  MaterialCategory,
  MaterialType,
  MATERIAL_CATEGORY_LABELS,
  MATERIAL_TYPE_LABELS,
} from "../../types/material.types";
import { Badge, BadgeProps } from "../ui/Badge";
import {
  FileTextIcon,
  ExternalLinkIcon,
  ImageIcon,
  ListIcon,
  BookOpenIcon,
} from "../ui/Icons";

type BadgeVariant = NonNullable<BadgeProps["variant"]>;

const CATEGORY_VARIANTS: Record<MaterialCategory, BadgeVariant> = {
  SHORT_NOTE: "warning",
  NICE_SUMMARY: "success",
  LECTURE_MATERIAL: "info",
  GUIDELINE: "purple",
  OTHER: "neutral",
};

const TYPE_VARIANTS: Record<MaterialType, BadgeVariant> = {
  PDF: "danger",
  DOCUMENT: "info",
  IMAGE: "purple",
  LINK: "neutral",
  TEXT: "success",
};

const TYPE_ICONS: Record<MaterialType, React.ComponentType<{ className?: string }>> = {
  PDF: FileTextIcon,
  DOCUMENT: FileTextIcon,
  IMAGE: ImageIcon,
  LINK: ExternalLinkIcon,
  TEXT: ListIcon,
};

/** Icon for a delivery format, falling back safely for unknown values. */
export function getMaterialTypeIcon(
  type: MaterialType
): React.ComponentType<{ className?: string }> {
  return TYPE_ICONS[type] || FileTextIcon;
}

/** Icon for a category. All categories share one glyph today. */
export function getMaterialCategoryIcon(): React.ComponentType<{ className?: string }> {
  return BookOpenIcon;
}

export function CategoryBadge({
  category,
  size = "sm",
}: {
  category: MaterialCategory;
  size?: "sm" | "md";
}) {
  return (
    <Badge variant={CATEGORY_VARIANTS[category] || "neutral"} size={size}>
      {MATERIAL_CATEGORY_LABELS[category] || category}
    </Badge>
  );
}

export function TypeBadge({
  type,
  size = "sm",
}: {
  type: MaterialType;
  size?: "sm" | "md";
}) {
  return (
    <Badge variant={TYPE_VARIANTS[type] || "neutral"} size={size}>
      {MATERIAL_TYPE_LABELS[type] || type}
    </Badge>
  );
}

/**
 * A material is only reachable by students when it is active, visible, and its
 * study deadline (if any) has not passed. The same rule runs server-side.
 */
export function getEffectiveVisibility(material: Material): {
  isExpired: boolean;
  isVisible: boolean;
} {
  const isExpired = material.deadlineAt
    ? new Date(material.deadlineAt) < new Date()
    : false;
  const isVisible =
    material.visibility === "VISIBLE" && material.status === "ACTIVE" && !isExpired;

  return { isExpired, isVisible };
}

/** Human-readable file size, or null when the size is unknown. */
export function formatFileSize(bytes?: number | null): string | null {
  if (bytes === undefined || bytes === null || bytes <= 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
