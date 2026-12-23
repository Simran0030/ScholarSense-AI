import fitz


def extract_text_from_pdf(file_bytes: bytes):

    document = fitz.open(
        stream=file_bytes,
        filetype="pdf"
    )

    pages = []

    for page in document:

        text = page.get_text()

        if text:
            pages.append(text)

    document.close()

    full_text = "\n".join(pages)

    return full_text.strip()