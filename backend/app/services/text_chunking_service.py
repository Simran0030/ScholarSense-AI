def clean_text(text: str) -> str:
    """
    Clean extracted PDF text.
    """

    # Replace multiple spaces/newlines with a single space
    text = " ".join(text.split())

    return text.strip()


def split_text(
    text: str,
    chunk_size: int = 1500,
    overlap: int = 200
):
    """
    Split document text into overlapping chunks.

    chunk_size:
        Maximum number of characters in one chunk.

    overlap:
        Number of characters shared between consecutive chunks.
    """

    if not text:
        return []

    if overlap >= chunk_size:
        raise ValueError(
            "Overlap must be smaller than chunk size."
        )

    text = clean_text(text)

    chunks = []

    start = 0
    text_length = len(text)

    while start < text_length:

        end = start + chunk_size

        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        # Move forward while keeping overlap
        start = end - overlap

    return chunks