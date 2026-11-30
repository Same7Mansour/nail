from pathlib import Path
import sys


def escape_pdf_text(text: str) -> str:
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def wrap_line(text: str, max_chars: int = 92):
    words = text.split()
    if not words:
        return [""]

    lines = []
    current = words[0]

    for word in words[1:]:
        candidate = f"{current} {word}"
        if len(candidate) <= max_chars:
            current = candidate
        else:
            lines.append(current)
            current = word

    lines.append(current)
    return lines


def markdown_to_lines(markdown: str):
    lines = []
    for raw_line in markdown.splitlines():
        stripped = raw_line.strip()

        if not stripped:
            lines.append("")
            continue

        if stripped.startswith("# "):
            lines.append(stripped[2:].upper())
            lines.append("")
            continue

        if stripped.startswith("## "):
            lines.append(stripped[3:])
            lines.append("")
            continue

        if stripped.startswith("### "):
            lines.append(stripped[4:])
            continue

        if stripped.startswith("- "):
            lines.extend(wrap_line(f"* {stripped[2:]}"))
            continue

        if stripped[:3].isdigit() and stripped[1:3] == ". ":
            lines.extend(wrap_line(stripped))
            continue

        if len(stripped) > 2 and stripped[0].isdigit() and stripped[1] == "." and stripped[2] == " ":
            lines.extend(wrap_line(stripped))
            continue

        lines.extend(wrap_line(stripped))

    return lines


def build_pages(lines, lines_per_page=44):
    pages = []
    current = []

    for line in lines:
        current.append(line)
        if len(current) == lines_per_page:
            pages.append(current)
            current = []

    if current:
        pages.append(current)

    return pages


def build_content_stream(page_lines):
    chunks = ["BT", "/F1 11 Tf", "50 790 Td", "14 TL"]
    first_line = True

    for line in page_lines:
        safe = escape_pdf_text(line)
        if first_line:
            chunks.append(f"({safe}) Tj")
            first_line = False
        else:
            chunks.append("T*")
            chunks.append(f"({safe}) Tj")

    chunks.append("ET")
    return "\n".join(chunks).encode("latin-1", errors="replace")


def write_pdf(markdown_path: Path, output_path: Path):
    text = markdown_path.read_text(encoding="utf-8")
    lines = markdown_to_lines(text)
    pages = build_pages(lines)
    objects = []

    def add_object(data: bytes):
        objects.append(data)
        return len(objects)

    font_id = add_object(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    page_ids = []
    content_ids = []

    for page in pages:
        stream = build_content_stream(page)
        content_obj = (
            f"<< /Length {len(stream)} >>\nstream\n".encode("latin-1")
            + stream
            + b"\nendstream"
        )
        content_ids.append(add_object(content_obj))
        page_ids.append(None)

    pages_id_placeholder = add_object(b"")

    for index, content_id in enumerate(content_ids):
        page_obj = (
            f"<< /Type /Page /Parent {pages_id_placeholder} 0 R /MediaBox [0 0 595 842] "
            f"/Resources << /Font << /F1 {font_id} 0 R >> >> /Contents {content_id} 0 R >>"
        ).encode("latin-1")
        page_ids[index] = add_object(page_obj)

    kids = " ".join(f"{page_id} 0 R" for page_id in page_ids)
    objects[pages_id_placeholder - 1] = (
        f"<< /Type /Pages /Kids [{kids}] /Count {len(page_ids)} >>"
    ).encode("latin-1")

    catalog_id = add_object(
        f"<< /Type /Catalog /Pages {pages_id_placeholder} 0 R >>".encode("latin-1")
    )

    output = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offsets = [0]

    for index, obj in enumerate(objects, start=1):
        offsets.append(len(output))
        output.extend(f"{index} 0 obj\n".encode("latin-1"))
        output.extend(obj)
        output.extend(b"\nendobj\n")

    xref_start = len(output)
    output.extend(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
    output.extend(b"0000000000 65535 f \n")

    for offset in offsets[1:]:
        output.extend(f"{offset:010d} 00000 n \n".encode("latin-1"))

    output.extend(
        (
            f"trailer\n<< /Size {len(objects) + 1} /Root {catalog_id} 0 R >>\n"
            f"startxref\n{xref_start}\n%%EOF"
        ).encode("latin-1")
    )

    output_path.write_bytes(output)


def main():
    if len(sys.argv) != 3:
        raise SystemExit("Usage: python tools/generate_pdf_from_markdown.py <source.md> <target.pdf>")

    source = Path(sys.argv[1]).resolve()
    target = Path(sys.argv[2]).resolve()
    write_pdf(source, target)
    print(target)


if __name__ == "__main__":
    main()
