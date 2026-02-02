document.addEventListener("DOMContentLoaded", () => {
  const editor = document.getElementById("message");
  const btnBold = document.getElementById("btn-bold");
  const btnItalic = document.getElementById("btn-italic");
  const btnQuote = document.getElementById("btn-quote");
  const btnUndo = document.getElementById("btn-undo");
  const btnRedo = document.getElementById("btn-redo");

  const format = (cmd, value = null) => {
    document.execCommand(cmd, false, value);
    editor.focus();
    updateToolbar();
  };

  const updateToolbar = () => {
    btnBold.classList.toggle("active", document.queryCommandState("bold"));
    btnItalic.classList.toggle("active", document.queryCommandState("italic"));
    const block = document.queryCommandValue("formatBlock").toLowerCase();
    btnQuote.classList.toggle("active", block === "blockquote");
  };

  const toggleBlockQuote = () => {
    const current = document.queryCommandValue("formatBlock").toLowerCase();
    document.execCommand(
      "formatBlock",
      false,
      current === "blockquote" ? "p" : "blockquote"
    );
    editor.focus();
    updateToolbar();
  };

  btnBold.addEventListener("click", () => format("bold"));
  btnItalic.addEventListener("click", () => format("italic"));
  btnQuote.addEventListener("click", () => toggleBlockQuote());
  btnUndo.addEventListener("click", () => format("undo"));
  btnRedo.addEventListener("click", () => format("redo"));

  editor.addEventListener("keyup", updateToolbar);
  editor.addEventListener("mouseup", updateToolbar);

  editor.addEventListener("keydown", (e) => {
    if (!e.ctrlKey) return;

    switch (e.code) {
      case "KeyB":
        e.preventDefault();
        format("bold");
        break;
      case "KeyI":
        e.preventDefault();
        format("italic");
        break;
      case "KeyQ":
        e.preventDefault();
        toggleBlockQuote();
        break;
      case "KeyZ":
        e.preventDefault();
        format("undo");
        break;
      case "KeyY":
        e.preventDefault();
        format("redo");
        break;
    }
  });

  editor.addEventListener("paste", (e) => {
    e.preventDefault();

    // استخراج النص العادي فقط من الحافظة
    const text = (e.clipboardData || window.clipboardData).getData("text");

    // إدراج النص مكان المؤشر
    document.execCommand("insertText", false, text);
  });

  updateToolbar();
});
