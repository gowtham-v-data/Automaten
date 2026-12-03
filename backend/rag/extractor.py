import io
import re
from pathlib import Path
from pypdf import PdfReader
from docx import Document as DocxDocument


def clean_text(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def extract_text_from_bytes(filename: str, data: bytes) -> str:
    ext = Path(filename).suffix.lower()

    if ext == ".pdf":
        reader = PdfReader(io.BytesIO(data))
        pages = []
        for idx, page in enumerate(reader.pages):
            txt = page.extract_text() or ""
            if txt.strip():
                pages.append(f"[Page {idx + 1}]\n{txt}")
        return clean_text("\n\n".join(pages))

    if ext == ".docx":
        doc = DocxDocument(io.BytesIO(data))
        paras = [p.text for p in doc.paragraphs if p.text.strip()]
        for table in doc.tables:
            for row in table.rows:
                cells = [c.text.strip() for c in row.cells if c.text.strip()]
                if cells:
                    paras.append(" | ".join(cells))
        return clean_text("\n\n".join(paras))

    # Plain text / markdown / csv / json / html fallback
    return clean_text(data.decode("utf-8", errors="replace"))
