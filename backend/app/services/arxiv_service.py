
import time
import requests
import xml.etree.ElementTree as ET


ARXIV_URL = "https://export.arxiv.org/api/query"

# Keep a gap between requests from this service.
_last_request_time = 0.0


def search_papers(query: str, max_results: int = 10):
    global _last_request_time

    query = query.strip()

    if not query:
        return []

    # Avoid sending requests too frequently.
    elapsed = time.monotonic() - _last_request_time

    if elapsed < 3:
        time.sleep(3 - elapsed)

    params = {
        "search_query": f"all:{query}",
        "start": 0,
        "max_results": max(1, min(int(max_results), 20)),
    }

    headers = {
        "User-Agent": "ScholarSenseAI/1.0"
    }

    response = None

    # Retry temporary errors, including HTTP 429.
    for attempt in range(4):
        try:
            response = requests.get(
                ARXIV_URL,
                params=params,
                headers=headers,
                timeout=30,
            )

            _last_request_time = time.monotonic()

            if response.status_code == 429:
                if attempt == 3:
                    raise RuntimeError(
                        "arXiv rate limit persists. "
                        "Please wait before searching again."
                    )

                retry_after = response.headers.get("Retry-After")

                try:
                    delay = (
                        int(retry_after)
                        if retry_after
                        else 3 * (2 ** attempt)
                    )
                except ValueError:
                    delay = 3 * (2 ** attempt)

                time.sleep(max(3, min(delay, 30)))
                continue

            response.raise_for_status()
            break

        except requests.RequestException as exc:
            if attempt == 3:
                raise RuntimeError(
                    f"Paper retrieval failed: {exc}"
                ) from exc

            time.sleep(3 * (2 ** attempt))

    if response is None or response.status_code == 429:
        raise RuntimeError(
            "Unable to retrieve papers from arXiv. "
            "Please wait and try again."
        )

    root = ET.fromstring(response.content)

    namespace = {
        "atom": "http://www.w3.org/2005/Atom"
    }

    papers = []

    for entry in root.findall("atom:entry", namespace):

        title_element = entry.find("atom:title", namespace)
        summary_element = entry.find("atom:summary", namespace)
        published_element = entry.find("atom:published", namespace)
        paper_id_element = entry.find("atom:id", namespace)

        title = (
            " ".join(title_element.text.split())
            if title_element is not None and title_element.text
            else ""
        )

        summary = (
            " ".join(summary_element.text.split())
            if summary_element is not None and summary_element.text
            else ""
        )

        published = (
            published_element.text
            if published_element is not None
            else ""
        )

        paper_url = (
            paper_id_element.text
            if paper_id_element is not None
            else ""
        )

        authors = []

        for author in entry.findall("atom:author", namespace):
            name_element = author.find("atom:name", namespace)

            if name_element is not None and name_element.text:
                authors.append(name_element.text)

        pdf_url = ""

        for link in entry.findall("atom:link", namespace):
            if link.attrib.get("title") == "pdf":
                pdf_url = link.attrib.get("href", "")
                break

        papers.append({
            "title": title,
            "authors": authors,
            "summary": summary,
            "published": published,
            "paper_url": paper_url,
            "pdf_url": pdf_url,
        })

    return papers
