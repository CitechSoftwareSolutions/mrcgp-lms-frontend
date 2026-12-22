"use client";

import React, { useEffect } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Link as LinkIcon,
  Minus,
  Quote,
  Undo,
  Redo,
} from "lucide-react";
import { NOTE_CONTENT_CLASS, isNoteHtml, plainNoteToHtml } from "./NoteContent";

/**
 * The editor admins write notes in. Pasting from a web page or a Word
 * document keeps its headings, bold text, lists and links; anything else is
 * dropped by the server when the note is saved.
 */
export function NoteEditor({
  value,
  onChange,
  placeholder = "Write the note here, or paste it from a web page or document...",
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
        codeBlock: false,
      }),
    ],
    // A note written before the editor existed opens with its lists intact
    content: value ? (isNoteHtml(value) ? value : plainNoteToHtml(value)) : "",
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => onChange(ed.isEmpty ? "" : ed.getHTML()),
    editorProps: {
      attributes: {
        class: `${NOTE_CONTENT_CLASS} min-h-[220px] max-h-[460px] overflow-y-auto px-4 py-3 focus:outline-none`,
        "data-placeholder": placeholder,
      },
    },
  });

  // Clearing the form (a new upload) empties the editor too
  useEffect(() => {
    if (editor && value === "" && !editor.isEmpty) editor.commands.clearContent();
  }, [value, editor]);

  if (!editor) {
    return (
      <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-xs text-slate-400">
        Loading editor...
      </div>
    );
  }

  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900 focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary/60 transition-all">
      <Toolbar editor={editor} />
      <div className="relative">
        {editor.isEmpty && (
          <p className="absolute left-4 top-3 text-sm text-slate-400 pointer-events-none m-0">{placeholder}</p>
        )}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const setLink = () => {
    const previous = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link address (leave empty to remove the link)", previous || "https://");
    if (url === null) return;
    if (url.trim() === "" || url.trim() === "https://") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  const groups: { title: string; icon: React.ReactNode; onClick: () => void; active?: boolean }[][] = [
    [
      {
        title: "Large heading",
        icon: <Heading2 className="w-4 h-4" />,
        onClick: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
        active: editor.isActive("heading", { level: 2 }),
      },
      {
        title: "Small heading",
        icon: <Heading3 className="w-4 h-4" />,
        onClick: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
        active: editor.isActive("heading", { level: 3 }),
      },
    ],
    [
      {
        title: "Bold",
        icon: <Bold className="w-4 h-4" />,
        onClick: () => editor.chain().focus().toggleBold().run(),
        active: editor.isActive("bold"),
      },
      {
        title: "Italic",
        icon: <Italic className="w-4 h-4" />,
        onClick: () => editor.chain().focus().toggleItalic().run(),
        active: editor.isActive("italic"),
      },
      {
        title: "Underline",
        icon: <UnderlineIcon className="w-4 h-4" />,
        onClick: () => editor.chain().focus().toggleUnderline().run(),
        active: editor.isActive("underline"),
      },
      {
        title: "Link",
        icon: <LinkIcon className="w-4 h-4" />,
        onClick: setLink,
        active: editor.isActive("link"),
      },
    ],
    [
      {
        title: "Bullet list",
        icon: <List className="w-4 h-4" />,
        onClick: () => editor.chain().focus().toggleBulletList().run(),
        active: editor.isActive("bulletList"),
      },
      {
        title: "Numbered list",
        icon: <ListOrdered className="w-4 h-4" />,
        onClick: () => editor.chain().focus().toggleOrderedList().run(),
        active: editor.isActive("orderedList"),
      },
      {
        title: "Quote",
        icon: <Quote className="w-4 h-4" />,
        onClick: () => editor.chain().focus().toggleBlockquote().run(),
        active: editor.isActive("blockquote"),
      },
      {
        title: "Divider line",
        icon: <Minus className="w-4 h-4" />,
        onClick: () => editor.chain().focus().setHorizontalRule().run(),
      },
    ],
    [
      { title: "Undo", icon: <Undo className="w-4 h-4" />, onClick: () => editor.chain().focus().undo().run() },
      { title: "Redo", icon: <Redo className="w-4 h-4" />, onClick: () => editor.chain().focus().redo().run() },
    ],
  ];

  return (
    <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700">
      {groups.map((group, gi) => (
        <React.Fragment key={gi}>
          {gi > 0 && <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />}
          {group.map((btn) => (
            <button
              key={btn.title}
              type="button"
              title={btn.title}
              aria-label={btn.title}
              aria-pressed={btn.active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={btn.onClick}
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                btn.active
                  ? "bg-primary/10 text-primary"
                  : "text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              {btn.icon}
            </button>
          ))}
        </React.Fragment>
      ))}
    </div>
  );
}
