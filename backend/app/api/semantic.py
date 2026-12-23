
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import APIRouter, HTTPException


BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env")

router = APIRouter(
    prefix="/semantic",
    tags=["Semantic Research"]
)


def process_papers(topic, papers, source):

    if not papers:
        return {
            "topic": topic,
            "source": source,
            "total_papers": 0,
            "total_clusters": 0,
            "papers": [],
            "similarity": [],
            "clusters": [],
            "message": "No papers were found for this topic."
        }

    try:
        from app.services.embedding_service import (
            create_embeddings,
            calculate_similarity,
            rank_papers
        )

        from app.services.clustering_service import cluster_papers

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Service import failed: {type(exc).__name__}: {exc}"
        ) from exc

    # Generate embeddings
    try:
        embeddings = create_embeddings(papers)

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Embedding generation failed: {type(exc).__name__}: {exc}"
        ) from exc

    # Calculate similarity
    try:
        similarity = calculate_similarity(embeddings)

        if similarity is None:
            similarity_data = []
        elif hasattr(similarity, "tolist"):
            similarity_data = similarity.tolist()
        else:
            similarity_data = similarity

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Similarity calculation failed: {type(exc).__name__}: {exc}"
        ) from exc

    # Rank papers
    try:
        ranked_papers = rank_papers(topic, papers)

        if ranked_papers is None:
            ranked_papers = papers

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Paper ranking failed: {type(exc).__name__}: {exc}"
        ) from exc

    # Preserve original metadata
    original_by_title = {
        str(paper.get("title", "")).strip().lower(): paper
        for paper in papers
        if isinstance(paper, dict)
    }

    if isinstance(ranked_papers, list):

        enriched_papers = []

        for ranked in ranked_papers:

            if isinstance(ranked, dict):

                title = str(
                    ranked.get("title", "")
                ).strip().lower()

                original = original_by_title.get(title, {})

                enriched_papers.append({
                    **original,
                    **ranked
                })

            else:
                enriched_papers.append(ranked)

        ranked_papers = enriched_papers

    # Perform clustering
    try:
        cluster_result = cluster_papers(
            embeddings,
            papers
        )

        clusters = cluster_result["clusters"]

        total_clusters = cluster_result["total_clusters"]

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Paper clustering failed: {type(exc).__name__}: {exc}"
        ) from exc

    return {
        "topic": topic,
        "source": source,
        "total_papers": len(papers),
        "total_clusters": total_clusters,
        "papers": ranked_papers,
        "similarity": similarity_data,
        "clusters": clusters
    }


@router.get("/")
def semantic_search(topic: str):

    if not topic or not topic.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter a research topic."
        )

    try:
        from app.services.arxiv_service import search_papers

        papers = search_papers(
            topic.strip(),
            max_results=10
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"ArXiv paper retrieval failed: {type(exc).__name__}: {exc}"
        ) from exc

    return process_papers(
        topic.strip(),
        papers,
        "ArXiv"
    )


@router.get("/google-scholar")
def google_scholar_search(topic: str):

    if not topic or not topic.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter a research topic."
        )

    api_key = os.getenv("SERPAPI_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="SERPAPI_API_KEY is missing from backend .env"
        )

    try:
        import serpapi

        client = serpapi.Client(api_key=api_key)

        results = client.search({
            "engine": "google_scholar",
            "q": topic.strip(),
            "hl": "en",
            "num": 10
        })

        organic_results = results.get(
            "organic_results",
            []
        )

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Google Scholar API error: {type(exc).__name__}: {exc}"
        ) from exc

    papers = []

    for item in organic_results:

        publication_info = item.get("publication_info") or {}

        authors = publication_info.get("authors", [])

        if isinstance(authors, list):
            authors = [
                author.get("name", "")
                if isinstance(author, dict)
                else str(author)
                for author in authors
            ]

        inline_links = item.get("inline_links") or {}
        cited_by = inline_links.get("cited_by") or {}

        citations = cited_by.get("total", 0)

        pdf_url = ""

        for resource in item.get("resources", []):

            if resource.get("file_format", "").lower() == "pdf":
                pdf_url = resource.get("link", "")
                break

        paper = {
            "title": item.get("title", ""),
            "summary": item.get("snippet", ""),
            "published": publication_info.get("summary", ""),
            "authors": authors,
            "id": item.get("result_id", ""),
            "link": item.get("link", ""),
            "pdf_url": pdf_url,
            "citations": citations,
            "source": "Google Scholar"
        }

        if paper["title"]:
            papers.append(paper)

    return process_papers(
        topic.strip(),
        papers,
        "Google Scholar"
    )
