"use client";

import { ModuleContentType, moduleHolds } from "@/types/course.types";
import React, { useEffect, useState } from "react";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { NoteEditor } from "./NoteEditor";
import { Button } from "../ui/Button";
import { apiRequest } from "../../services/api";
import {
  Material,
  MaterialCategory,
  MATERIAL_CATEGORIES,
  MATERIAL_CATEGORY_LABELS,
  MATERIAL_TYPE_ACCEPT,
  MATERIAL_TYPE_LABELS,
  UpdateMaterialInput,
} from "../../types/material.types";
import { moduleChoice } from "@/utils/subModules";

// Vercel refuses request bodies over 4.5 MB, so a replacement file has to stay
// under that once the form fields are added.
const MAX_REPLACEMENT_MB = 4;

const FIELD_CLASS =
  "w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-primary";
const LABEL_CLASS = "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1";

/** An ISO date as the value a datetime-local input expects, in local time. */
function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

interface EditMaterialModalProps {
  material: Material | null;
  onClose: () => void;
  /** Saves only what changed; throws so the form can show the reason. */
  onSave: (material: Material, changes: UpdateMaterialInput) => Promise<void>;
}

/**
 * Edit a material after upload: its title, description, category, module,
 * deadline, and its content (link, note text, or a replacement file).
 * Copies uploaded for several batches all change together on the server.
 */
export function EditMaterialModal({ material, onClose, onSave }: EditMaterialModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<MaterialCategory>("OTHER");
  const [moduleId, setModuleId] = useState<number | "">("");
  const [deadline, setDeadline] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [textContent, setTextContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [modules, setModules] = useState<{ moduleId: number; moduleName: string; parentModuleId?: number | null }[]>([]);
  // Main modules first; a chosen module's sub-modules in a second dropdown
  const choice = moduleChoice(modules, (m) => m.moduleId, (m) => m.parentModuleId, moduleId);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Start from the material's current values each time one is opened
  const [loadedId, setLoadedId] = useState<number | null>(null);
  if (material && loadedId !== material.materialId) {
    setLoadedId(material.materialId);
    setTitle(material.title);
    setDescription(material.description || "");
    setCategory(material.category);
    setModuleId(material.moduleId);
    setDeadline(toLocalInput(material.deadlineAt));
    setLinkUrl(material.materialType === "LINK" ? material.fileUrl : "");
    setTextContent(material.textContent || "");
    setFile(null);
    setError(null);
  }
  if (!material && loadedId !== null) setLoadedId(null);

  // The modules of the material's own course, for moving it between them
  const courseId = material?.module?.courseId;
  useEffect(() => {
    if (!courseId) return;
    let ignore = false;
    apiRequest<{ data: Array<{ moduleId: number; moduleName: string; parentModuleId?: number | null; contentType?: ModuleContentType }> }>(
      `/api/courses/${courseId}/modules`
    )
      .then((res) => {
        // Only the modules that hold materials, sub-modules under their main module
        if (!ignore) setModules((res.data || []).filter((m) => moduleHolds(m, "MATERIALS")));
      })
      .catch(() => {
        if (!ignore) setModules([]);
      });
    return () => {
      ignore = true;
    };
  }, [courseId]);

  if (!material) return null;

  const type = material.materialType;
  const isFileType = type === "PDF" || type === "DOCUMENT" || type === "IMAGE";
  const copyCount = material.copyBatches?.length ?? 0;

  const handleFile = (next: File | null) => {
    setError(null);
    if (next && next.size > MAX_REPLACEMENT_MB * 1024 * 1024) {
      setError(
        `"${next.name}" is ${(next.size / (1024 * 1024)).toFixed(1)} MB. The largest file you can upload is ${MAX_REPLACEMENT_MB} MB.`
      );
      setFile(null);
      return;
    }
    setFile(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("The title cannot be empty.");
      return;
    }

    const changes: UpdateMaterialInput = {};
    if (title.trim() !== material.title) changes.title = title.trim();
    if (description.trim() !== (material.description || "")) changes.description = description.trim();
    if (category !== material.category) changes.category = category;
    if (moduleId !== "" && moduleId !== material.moduleId) changes.moduleId = moduleId;
    if (deadline !== toLocalInput(material.deadlineAt)) {
      changes.deadlineAt = deadline ? new Date(deadline).toISOString() : null;
    }
    if (type === "LINK" && linkUrl.trim() !== material.fileUrl) changes.fileUrl = linkUrl.trim();
    if (type === "TEXT" && textContent !== (material.textContent || "")) changes.textContent = textContent;
    if (isFileType && file) changes.file = file;

    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }

    setIsSaving(true);
    try {
      await onSave(material, changes);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "The changes could not be saved.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(material)}
      onClose={() => !isSaving && onClose()}
      title="Edit Material"
      subtitle={`${MATERIAL_TYPE_LABELS[type] ?? type} · Material #${material.materialId}`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {copyCount > 1 && (
          <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 m-0">
            This material was uploaded for {copyCount} batches. Your changes apply to all of them.
          </p>
        )}

        <Input label="Title *" value={title} onChange={(e) => setTitle(e.target.value)} />

        <div>
          <label className={LABEL_CLASS}>Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className={FIELD_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={LABEL_CLASS}>Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MaterialCategory)}
              className={FIELD_CLASS}
            >
              {MATERIAL_CATEGORIES.map((value) => (
                <option key={value} value={value}>
                  {MATERIAL_CATEGORY_LABELS[value]}
                </option>
              ))}
            </select>
          </div>

          {modules.length > 1 && (
            <div>
              <label className={LABEL_CLASS}>Module</label>
              <select
                value={choice.mainId}
                onChange={(e) => setModuleId(Number(e.target.value))}
                className={FIELD_CLASS}
              >
                {choice.mains.map((m) => (
                  <option key={m.moduleId} value={m.moduleId}>
                    {m.moduleName}
                  </option>
                ))}
              </select>
              {choice.subs.length > 0 && choice.mainId !== "" && (
                <>
                  <label className={`${LABEL_CLASS} mt-3`}>Sub-module</label>
                  <select
                    value={moduleId}
                    onChange={(e) => setModuleId(Number(e.target.value))}
                    className={FIELD_CLASS}
                  >
                    <option value={choice.mainId}>None (the module itself)</option>
                    {choice.subs.map((m) => (
                      <option key={m.moduleId} value={m.moduleId}>
                        {m.moduleName}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
          )}
        </div>

        {type === "LINK" && (
          <Input label="Link URL *" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
        )}

        {type === "TEXT" && (
          <div>
            <span className={LABEL_CLASS}>Note *</span>
            <NoteEditor value={textContent} onChange={setTextContent} />
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
              Students read this as a page in the LMS. The PDF copy for downloading is made again from it.
            </span>
          </div>
        )}

        {isFileType && (
          <div>
            <label className={LABEL_CLASS}>Replace file</label>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0 mb-1.5">
              Current: {material.fileName || "file"}. Leave empty to keep it.
            </p>
            <input
              type="file"
              accept={MATERIAL_TYPE_ACCEPT[type]}
              onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 dark:file:bg-slate-800 file:text-slate-700 dark:file:text-slate-200 cursor-pointer"
            />
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
              Up to {MAX_REPLACEMENT_MB} MB.
            </span>
          </div>
        )}

        <div>
          <label className={LABEL_CLASS}>Deadline</label>
          <div className="flex items-center gap-2">
            <input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className={FIELD_CLASS}
            />
            {deadline && (
              <Button type="button" variant="outline" size="sm" onClick={() => setDeadline("")}>
                Clear
              </Button>
            )}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
            Students stop seeing the material once the deadline passes.
          </span>
        </div>

        {error && (
          <p className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2 m-0">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
