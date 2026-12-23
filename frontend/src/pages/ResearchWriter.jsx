
import { useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import {
  Save,
  FolderOpen,
  ImagePlus,
  Plus,
  Bold,
  Italic,
  Heading2,
  List,
  ListOrdered,
} from "lucide-react";
import "./ResearchWriter.css";

export default function ResearchWriter() {
  const fileInput = useRef(null);

  const [title, setTitle] = useState("");
  const [saved, setSaved] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({
        inline: false,
        allowBase64: true,
      }),
    ],

    content: `
      <h2>Abstract</h2>
      <p>Write your research abstract here...</p>

      <h2>Keywords</h2>
      <p>Add your keywords...</p>

      <h2>1. Introduction</h2>
      <p>Introduce your research problem and objectives...</p>

      <h2>2. Literature Review</h2>
      <p>Discuss related research papers...</p>

      <h2>3. Methodology</h2>
      <p>Explain your research methodology...</p>

      <h2>4. Results and Discussion</h2>
      <p>Present and discuss your findings...</p>

      <h2>5. Conclusion and Future Work</h2>
      <p>Summarize your conclusions...</p>

      <h2>References</h2>
      <p>Add verified references here...</p>
    `,

    onUpdate: () => setSaved(false),
  });

  function addSection() {
    if (!editor) return;

    editor.chain().focus().insertContent(
      "<h2>New Section</h2><p>Write your content here...</p>"
    ).run();
  }

  function addImage(event) {
    const file = event.target.files?.[0];

    if (!file || !editor) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Please select an image under 5 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      editor.chain().focus().setImage({
        src: reader.result,
        alt: file.name,
      }).run();
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  }

  function saveDraft() {
    if (!editor) return;

    const draft = {
      title,
      content: editor.getHTML(),
      updatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(
        "scholarsense-research-draft",
        JSON.stringify(draft)
      );

      setSaved(true);
    } catch {
      alert("Draft could not be saved. Try removing large images.");
    }
  }

  function loadDraft() {
    if (!editor) return;

    try {
      const raw = localStorage.getItem(
        "scholarsense-research-draft"
      );

      if (!raw) {
        alert("No saved draft found.");
        return;
      }

      const draft = JSON.parse(raw);

      setTitle(draft.title || "");
      editor.commands.setContent(draft.content || "");
      setSaved(true);
    } catch {
      alert("Could not load the saved draft.");
    }
  }

  if (!editor) {
    return <p>Loading research editor...</p>;
  }

  return (
    <div className="research-writer">

      {/* Header */}

      <header className="writer-header">
        <div>
          <p className="writer-eyebrow">
            SCHOLARSENSE AI / WRITING SPACE
          </p>

          <h1>Research Workspace</h1>

          <p>
            Create, edit and organize your academic research paper.
          </p>
        </div>

        <div className="writer-actions">
          <button type="button" onClick={loadDraft}>
            <FolderOpen size={16} />
            Load Draft
          </button>

          <button
            type="button"
            className="primary-btn"
            onClick={saveDraft}
          >
            <Save size={16} />
            {saved ? "Saved ✓" : "Save Draft"}
          </button>
        </div>
      </header>

      {/* Main Layout */}

      <div className="writer-layout">

        {/* Paper Editor */}

        <main className="paper-area">

          <input
            className="paper-title"
            placeholder="Enter your research paper title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setSaved(false);
            }}
          />

          <p className="author-line">
            Author name · Institution · Email
          </p>

          {/* Toolbar */}

          <div className="editor-toolbar">

            <button
              type="button"
              className={editor.isActive("bold") ? "toolbar-active" : ""}
              onClick={() =>
                editor.chain().focus().toggleBold().run()
              }
              title="Bold"
            >
              <Bold size={17} />
            </button>

            <button
              type="button"
              className={editor.isActive("italic") ? "toolbar-active" : ""}
              onClick={() =>
                editor.chain().focus().toggleItalic().run()
              }
              title="Italic"
            >
              <Italic size={17} />
            </button>

            <button
              type="button"
              className={
                editor.isActive("heading", { level: 2 })
                  ? "toolbar-active"
                  : ""
              }
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 2 }).run()
              }
              title="Heading"
            >
              <Heading2 size={17} />
            </button>

            <button
              type="button"
              className={
                editor.isActive("bulletList") ? "toolbar-active" : ""
              }
              onClick={() =>
                editor.chain().focus().toggleBulletList().run()
              }
              title="Bullet list"
            >
              <List size={17} />
            </button>

            <button
              type="button"
              className={
                editor.isActive("orderedList") ? "toolbar-active" : ""
              }
              onClick={() =>
                editor.chain().focus().toggleOrderedList().run()
              }
              title="Numbered list"
            >
              <ListOrdered size={17} />
            </button>

            <button type="button" onClick={addSection}>
              <Plus size={16} />
              Add Section
            </button>

            <button
              type="button"
              onClick={() => fileInput.current?.click()}
            >
              <ImagePlus size={16} />
              Add Picture
            </button>

            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={addImage}
            />

          </div>

          {/* Document */}

          <article className="paper-document">
            <EditorContent editor={editor} />
          </article>

        </main>

        {/* Writing Suggestions */}

        <aside className="suggestions-panel">

          <h3>Writing Suggestions</h3>

          <p className="suggestion-note">
            Optional academic guidance. Your paper remains your own writing.
          </p>

          <div className="suggestion">
            <b>Research Structure</b>
            <p>
              Make sure your paper follows a logical academic structure.
            </p>
          </div>

          <div className="suggestion">
            <b>Evidence and Citations</b>
            <p>
              Verify facts, data and references using original sources.
            </p>
          </div>

          <div className="suggestion">
            <b>Methodology</b>
            <p>
              Clearly explain your research methods and procedures.
            </p>
          </div>

          <div className="suggestion">
            <b>Figures and Tables</b>
            <p>
              Add captions and explain every figure in your research.
            </p>
          </div>

          <div className="suggestion">
            <b>Conclusion</b>
            <p>
              Connect your findings with your original research objectives.
            </p>
          </div>

        </aside>

      </div>
    </div>
  );
}
