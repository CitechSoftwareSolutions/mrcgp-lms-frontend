"use client";

import React, { useMemo } from "react";

/**
 * Styling for a formatted note, shared by the admin editor and the student's
 * note page so both look the same.
 */
export const NOTE_CONTENT_CLASS = [
  "text-[15px] leading-7 text-slate-700 dark:text-slate-300 break-words",
  "[&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-slate-900 dark:[&_h1]:text-white [&_h1]:mt-8 [&_h1]:mb-3 [&_h1]:leading-tight",
  "[&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900 dark:[&_h2]:text-white [&_h2]:mt-7 [&_h2]:mb-2.5 [&_h2]:leading-snug",
  "[&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-slate-800 dark:[&_h3]:text-slate-100 [&_h3]:mt-6 [&_h3]:mb-2",
  "[&_h4]:text-base [&_h4]:font-semibold [&_h4]:text-slate-800 dark:[&_h4]:text-slate-100 [&_h4]:mt-5 [&_h4]:mb-1.5",
  "[&>*:first-child]:mt-0",
  "[&_p]:my-3",
  "[&_strong]:font-semibold [&_strong]:text-slate-900 dark:[&_strong]:text-white [&_b]:font-semibold",
  "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:opacity-80",
  "[&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-3",
  "[&_li]:my-1 [&_li>p]:my-0 [&_li]:marker:text-primary",
  "[&_hr]:my-6 [&_hr]:border-slate-200 dark:[&_hr]:border-slate-700",
  "[&_blockquote]:border-l-4 [&_blockquote]:border-primary/40 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-slate-600 dark:[&_blockquote]:text-slate-400 [&_blockquote]:my-4",
  "[&_code]:font-mono [&_code]:text-[13px] [&_code]:bg-slate-100 dark:[&_code]:bg-slate-800 [&_code]:rounded [&_code]:px-1",
  "[&_pre]:bg-slate-100 dark:[&_pre]:bg-slate-800 [&_pre]:rounded-lg [&_pre]:p-3 [&_pre]:overflow-x-auto",
].join(" ");

/** True when the note is the editor's HTML rather than plain text from before the editor. */
export function isNoteHtml(value: string): boolean {
  return /<\/?(p|h[1-6]|ul|ol|li|strong|em|br|hr|blockquote|a)\b/i.test(value);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * A plain-text note as simple HTML: "-", "*", "•" and "1." lines become lists,
 * other lines paragraphs. Everything is escaped, so nothing in it can run.
 */
export function plainNoteToHtml(text: string): string {
  const out: string[] = [];
  let list: "ul" | "ol" | null = null;
  const closeList = () => {
    if (list) out.push(`</${list}>`);
    list = null;
  };
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      closeList();
      continue;
    }
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    const kind = bullet ? "ul" : numbered ? "ol" : null;
    if (kind) {
      if (list !== kind) {
        closeList();
        out.push(`<${kind}>`);
        list = kind;
      }
      out.push(`<li>${escapeHtml((bullet || numbered)![1])}</li>`);
    } else {
      closeList();
      out.push(`<p>${escapeHtml(line)}</p>`);
    }
  }
  closeList();
  return out.join("");
}

/**
 * A note as the student reads it. Formatted notes are cleaned by the server
 * before they are stored and again before they are sent; plain-text notes are
 * escaped here.
 */
export function NoteContent({ content, className = "" }: { content: string; className?: string }) {
  const html = useMemo(() => (isNoteHtml(content) ? content : plainNoteToHtml(content)), [content]);
  return <div className={`${NOTE_CONTENT_CLASS} ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
