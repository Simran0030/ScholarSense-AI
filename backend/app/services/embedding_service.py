from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
from functools import lru_cache


@lru_cache(maxsize=1)
def get_model():
    return SentenceTransformer("all-MiniLM-L6-v2")


def create_embeddings(papers):
    """
    Convert research papers into numerical vectors.
    """

    texts = []

    for paper in papers:

        title = paper.get("title", "")
        summary = paper.get("summary", "")

        text = title + " " + summary

        texts.append(text)

    embeddings = get_model().encode(texts)

    return embeddings


def calculate_similarity(embeddings):
    """
    Calculate similarity between all research papers.
    """

    similarity_matrix = cosine_similarity(embeddings)

    return similarity_matrix


def rank_papers(query, papers):
    """
    Rank papers according to their semantic relevance
    to the user's research query.
    """

    if not papers:
        return []

    # Convert user query into embedding
    query_embedding = get_model().encode([query])

    # Prepare paper text
    paper_texts = []

    for paper in papers:

        title = paper.get("title", "")
        summary = paper.get("summary", "")

        text = title + " " + summary

        paper_texts.append(text)

    # Convert papers into embeddings
    paper_embeddings = get_model().encode(paper_texts)

    # Compare query with every paper
    scores = cosine_similarity(
        query_embedding,
        paper_embeddings
    )[0]

    ranked_papers = []

    for index, score in enumerate(scores):

        paper = papers[index].copy()

        paper["relevance_score"] = round(
            float(score),
            4
        )

        ranked_papers.append(paper)

    # Highest relevance first
    ranked_papers.sort(
        key=lambda paper: paper["relevance_score"],
        reverse=True
    )

    return ranked_papers