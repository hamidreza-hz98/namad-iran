"use client";
import { useEffect, useId } from "react";
import { useEditor, EditorContent, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { Button, FormHelperText, Typography } from "@mui/material";
import type { TextFieldProps } from "@mui/material/TextField";
import { editorContent, RICH_PREFIX } from "@/lib/content/rich-format";

const icons: Record<string, React.ReactNode> = {
  درشت: <path d="M7 4h6a4 4 0 0 1 0 8H7zm0 8h7a4 4 0 0 1 0 8H7z" />,
  کج: (
    <>
      <path d="M11 4h8M5 20h8M15 4 9 20" />
    </>
  ),
  زیرخط: (
    <>
      <path d="M6 4v6a6 6 0 0 0 12 0V4M4 21h16" />
    </>
  ),
  خط‌خورده: (
    <>
      <path d="M4 12h16M17 6c-1-1.5-2.7-2-5-2-3 0-5 1.4-5 3.5 0 1.4.8 2.3 2.2 2.9M7 18c1 1.4 2.8 2 5 2 3 0 5-1.3 5-3.5 0-1.3-.7-2.2-2-2.8" />
    </>
  ),
  عنوان: (
    <>
      <path d="M3 5v14M13 5v14M3 12h10" />
      <text
        x="16"
        y="19"
        fill="currentColor"
        stroke="none"
        fontSize="10"
        fontWeight="700"
      >
        2
      </text>
    </>
  ),
  زیرعنوان: (
    <>
      <path d="M3 5v14M13 5v14M3 12h10" />
      <text
        x="16"
        y="19"
        fill="currentColor"
        stroke="none"
        fontSize="10"
        fontWeight="700"
      >
        3
      </text>
    </>
  ),
  فهرست: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <circle cx="4" cy="6" r="1" fill="currentColor" />
      <circle cx="4" cy="12" r="1" fill="currentColor" />
      <circle cx="4" cy="18" r="1" fill="currentColor" />
    </>
  ),
  شماره‌گذاری: (
    <>
      <path d="M10 6h10M10 12h10M10 18h10" />
      <text x="2" y="8" fill="currentColor" stroke="none" fontSize="7">
        1
      </text>
      <text x="2" y="18" fill="currentColor" stroke="none" fontSize="7">
        2
      </text>
    </>
  ),
  نقل‌قول: <path d="M10 7H5v5h5v4H6M19 7h-5v5h5v4h-4" />,
  لینک: (
    <>
      <path d="M10 13a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7l-1.6 1.6M14 11a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 0 0 5.7 5.7l1.6-1.6" />
    </>
  ),
  راست‌چین: <path d="M4 5h16M8 9h12M4 13h16M8 17h12M4 21h16" />,
  وسط‌چین: <path d="M4 5h16M7 9h10M4 13h16M7 17h10M4 21h16" />,
  چپ‌چین: <path d="M4 5h16M4 9h12M4 13h16M4 17h12M4 21h16" />,
  واگرد: <path d="m9 7-5 5 5 5M4 12h10a6 6 0 0 1 6 6" />,
  بازگردانی: <path d="m15 7 5 5-5 5m5-5H10a6 6 0 0 0-6 6" />,
  "پاک‌کردن قالب": (
    <>
      <path d="M4 5h14M11 5 7 17M4 20h8M14 14l6 6M20 14l-6 6" />
    </>
  ),
};

export function RichTextField({
  label,
  value,
  onChange,
  error,
  helperText,
}: TextFieldProps) {
  const inputValue = String(value || "");
  const labelId = useId();
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false },
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: editorContent(inputValue),
    editorProps: {
      attributes: {
        dir: "auto",
        role: "textbox",
        "aria-labelledby": labelId,
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor }) =>
      onChange?.({
        target: { value: editor.isEmpty ? "" : RICH_PREFIX + editor.getHTML() },
      } as React.ChangeEvent<HTMLInputElement>),
  });
  useEffect(() => {
    if (!editor || editor.isFocused) return;
    const content = editorContent(inputValue);
    if (editor.getHTML() !== content && !(editor.isEmpty && !inputValue))
      editor.commands.setContent(content, { emitUpdate: false });
  }, [editor, inputValue]);
  const state = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor
        ? {
            bold: editor.isActive("bold"),
            italic: editor.isActive("italic"),
            underline: editor.isActive("underline"),
            strike: editor.isActive("strike"),
            h2: editor.isActive("heading", { level: 2 }),
            h3: editor.isActive("heading", { level: 3 }),
            bullet: editor.isActive("bulletList"),
            ordered: editor.isActive("orderedList"),
            quote: editor.isActive("blockquote"),
            link: editor.isActive("link"),
            left: editor.isActive({ textAlign: "left" }),
            center: editor.isActive({ textAlign: "center" }),
            right: editor.isActive({ textAlign: "right" }),
          }
        : null,
  });
  if (!editor) return <Typography>{label}</Typography>;
  const link = () => {
    const href = window.prompt(
      "نشانی لینک (https:// یا mailto:)",
      editor.getAttributes("link").href || "",
    );
    if (href === null) return;
    if (!href.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    if (!/^(https?:\/\/|mailto:|tel:)/i.test(href.trim())) {
      window.alert(
        "نشانی باید با https://، http://، mailto: یا tel: شروع شود.",
      );
      return;
    }
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href: href.trim() })
      .run();
  };
  const actions = [
    ["درشت", state?.bold, () => editor.chain().focus().toggleBold().run()],
    ["کج", state?.italic, () => editor.chain().focus().toggleItalic().run()],
    [
      "زیرخط",
      state?.underline,
      () => editor.chain().focus().toggleUnderline().run(),
    ],
    [
      "خط‌خورده",
      state?.strike,
      () => editor.chain().focus().toggleStrike().run(),
    ],
    [
      "عنوان",
      state?.h2,
      () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    ],
    [
      "زیرعنوان",
      state?.h3,
      () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    ],
    [
      "فهرست",
      state?.bullet,
      () => editor.chain().focus().toggleBulletList().run(),
    ],
    [
      "شماره‌گذاری",
      state?.ordered,
      () => editor.chain().focus().toggleOrderedList().run(),
    ],
    [
      "نقل‌قول",
      state?.quote,
      () => editor.chain().focus().toggleBlockquote().run(),
    ],
    ["لینک", state?.link, link],
    [
      "راست‌چین",
      state?.right,
      () => editor.chain().focus().setTextAlign("right").run(),
    ],
    [
      "وسط‌چین",
      state?.center,
      () => editor.chain().focus().setTextAlign("center").run(),
    ],
    [
      "چپ‌چین",
      state?.left,
      () => editor.chain().focus().setTextAlign("left").run(),
    ],
    ["واگرد", false, () => editor.chain().focus().undo().run()],
    ["بازگردانی", false, () => editor.chain().focus().redo().run()],
    [
      "پاک‌کردن قالب",
      false,
      () => editor.chain().focus().unsetAllMarks().clearNodes().run(),
    ],
  ] as const;
  return (
    <div className={`rich-editor${error ? " rich-editor-error" : ""}`}>
      <Typography component="span" id={labelId} className="rich-editor-label">
        {label}
      </Typography>
      <div
        className="rich-editor-toolbar"
        role="toolbar"
        aria-label={`ابزار ویرایش ${label}`}
      >
        {actions.map(([name, active, action]) => (
          <Button
            key={name}
            type="button"
            size="small"
            aria-label={name}
            title={name}
            aria-pressed={!!active}
            onMouseDown={(e) => e.preventDefault()}
            onClick={action}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {icons[name]}
            </svg>
          </Button>
        ))}
      </div>
      <span className="rich-editor-scroll-hint">
        برای دیدن همه ابزارها، نوار را افقی بکشید.
      </span>
      <EditorContent editor={editor} />
      {helperText && (
        <FormHelperText error={error}>{helperText}</FormHelperText>
      )}
    </div>
  );
}
