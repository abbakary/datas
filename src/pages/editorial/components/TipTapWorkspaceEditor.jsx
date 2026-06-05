import { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import {
  Bold, Italic, Underline as UnderlineIcon, List, ListOrdered,
  AlignLeft, AlignCenter, AlignRight, Heading2,
} from "lucide-react";
import { FeaturePill } from "./EditorialPrimitives";

const AI_ACTIONS = [
  { id: "rewrite", label: "Rewrite" },
  { id: "summarize", label: "Summarize" },
  { id: "expand", label: "Expand" },
  { id: "translate", label: "Translate" },
  { id: "grammar", label: "Improve Grammar" },
  { id: "tags", label: "Generate Tags" },
  { id: "keywords", label: "Generate Keywords" },
];

function ToolbarBtn({ active, onClick, icon: Icon, title }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 32,
        height: 32,
        borderRadius: 8,
        border: `1px solid ${active ? "rgba(245,138,36,0.5)" : "transparent"}`,
        background: active ? "rgba(245,138,36,0.12)" : "transparent",
        color: active ? "#F58A24" : "inherit",
        cursor: "pointer",
      }}
    >
      <Icon size={15} />
    </button>
  );
}

export default function TipTapWorkspaceEditor({ content, onChange, cp, onAiAction }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Placeholder.configure({ placeholder: "Edit content with rich text, tables, and AI actions…" }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: content || "<p></p>",
    onUpdate: ({ editor: ed }) => onChange?.(ed.getHTML()),
  });

  useEffect(() => {
    if (editor && content !== undefined && editor.getHTML() !== content) {
      editor.commands.setContent(content || "<p></p>", false);
    }
  }, [content, editor]);

  if (!editor) return null;

  return (
    <div
      style={{
        border: `1px solid ${cp.cardBorder}`,
        borderRadius: 14,
        overflow: "hidden",
        background: cp.formBg,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 4,
          padding: "8px 10px",
          borderBottom: `1px solid ${cp.cardBorder}`,
          background: cp.bgElevated,
        }}
      >
        <ToolbarBtn
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
          icon={Bold}
          title="Bold"
        />
        <ToolbarBtn
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          icon={Italic}
          title="Italic"
        />
        <ToolbarBtn
          active={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          icon={UnderlineIcon}
          title="Underline"
        />
        <ToolbarBtn
          active={editor.isActive("heading", { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          icon={Heading2}
          title="Heading"
        />
        <ToolbarBtn
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          icon={List}
          title="Bullet list"
        />
        <ToolbarBtn
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          icon={ListOrdered}
          title="Numbered list"
        />
        <ToolbarBtn
          active={editor.isActive({ textAlign: "left" })}
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
          icon={AlignLeft}
          title="Align left"
        />
        <ToolbarBtn
          active={editor.isActive({ textAlign: "center" })}
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          icon={AlignCenter}
          title="Align center"
        />
        <ToolbarBtn
          active={editor.isActive({ textAlign: "right" })}
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
          icon={AlignRight}
          title="Align right"
        />
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          padding: "10px 12px",
          borderBottom: `1px solid ${cp.cardBorder}`,
          background: cp.card,
        }}
      >
        {AI_ACTIONS.map((a) => (
          <FeaturePill
            key={a.id}
            active={false}
            onClick={() => onAiAction?.(a.id)}
            label={a.label}
            cp={cp}
          />
        ))}
      </div>

      <div
        className="editorial-tiptap-body"
        style={{
          minHeight: 220,
          padding: "14px 16px",
          color: cp.text,
          fontSize: 14,
          lineHeight: 1.65,
        }}
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
