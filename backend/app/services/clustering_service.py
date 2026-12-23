
import numpy as np

from sklearn.cluster import KMeans
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def get_paper_text(paper):
    """Extract available text from a research paper."""

    if isinstance(paper, str):
        return paper

    if isinstance(paper, dict):
        title = paper.get("title", "")
        abstract = paper.get("abstract", "")
        summary = paper.get("summary", "")
        return f"{title} {abstract} {summary}".strip()

    return ""


def get_paper_title(paper, index):
    if isinstance(paper, dict):
        return (
            paper.get("title")
            or paper.get("paper_title")
            or f"Research Paper {index + 1}"
        )

    return f"Research Paper {index + 1}"


def extract_keywords(texts, limit=6):
    """Extract important terms shared across cluster papers."""

    valid_texts = [text for text in texts if text.strip()]

    if not valid_texts:
        return []

    try:
        vectorizer = TfidfVectorizer(
            stop_words="english",
            max_features=100,
            ngram_range=(1, 2)
        )

        matrix = vectorizer.fit_transform(valid_texts)

        scores = np.asarray(matrix.mean(axis=0)).flatten()
        terms = vectorizer.get_feature_names_out()

        ranked_indices = scores.argsort()[::-1]

        return [
            str(terms[i])
            for i in ranked_indices
            if scores[i] > 0
        ][:limit]

    except ValueError:
        return []


def generate_cluster_reason(keywords, paper_count, similarity):
    """Generate an explanation based on actual cluster evidence."""

    if keywords:
        keyword_text = ", ".join(keywords[:4])

        reason = (
            f"These {paper_count} papers are grouped together because "
            "their Sentence Transformer embeddings are close to the "
            "same K-Means cluster centre. Their available titles and "
            "abstracts also share important research terms such as "
            f"{keyword_text}. These terms indicate a common research "
            "theme. The grouping is based on semantic similarity, "
            "not just matching words."
        )

    else:
        reason = (
            f"These {paper_count} papers are grouped together because "
            "their semantic embeddings are close to the same K-Means "
            "cluster centre. However, the available paper text is "
            "insufficient to identify reliable common keywords. "
            "More detailed abstracts are needed for a stronger "
            "textual explanation."
        )

    return reason


def cluster_papers(embeddings, papers):

    if not papers:
        return {
            "total_papers": 0,
            "total_clusters": 0,
            "clusters": []
        }

    embeddings = np.asarray(embeddings, dtype=float)

    if embeddings.ndim != 2:
        raise ValueError("Embeddings must be a 2D array.")

    if embeddings.shape[0] != len(papers):
        raise ValueError(
            "Number of embeddings must match number of papers."
        )

    if not np.isfinite(embeddings).all():
        raise ValueError("Embeddings contain invalid values.")

    total_papers = len(papers)

    if total_papers <= 3:
        number_of_clusters = 1
    elif total_papers <= 6:
        number_of_clusters = 2
    else:
        number_of_clusters = 3

    number_of_clusters = min(
        number_of_clusters,
        total_papers
    )

    model = KMeans(
        n_clusters=number_of_clusters,
        random_state=42,
        n_init=10
    )

    labels = model.fit_predict(embeddings)

    paper_texts = [
        get_paper_text(paper)
        for paper in papers
    ]

    clusters = []

    for cluster_id in sorted(set(labels)):

        indices = [
            index
            for index, label in enumerate(labels)
            if label == cluster_id
        ]

        cluster_paper_list = [
            papers[index]
            for index in indices
        ]

        cluster_texts = [
            paper_texts[index]
            for index in indices
        ]

        cluster_embeddings = embeddings[indices]

        centroid = model.cluster_centers_[cluster_id]

        similarity_scores = cosine_similarity(
            cluster_embeddings,
            centroid.reshape(1, -1)
        ).flatten()

        average_similarity = float(
            np.mean(similarity_scores)
        )

        keywords = extract_keywords(cluster_texts)

        if keywords:
            cluster_title = " & ".join(
                word.title() for word in keywords[:2]
            )
        else:
            cluster_title = f"Research Theme {int(cluster_id) + 1}"

        reason = generate_cluster_reason(
            keywords,
            len(indices),
            average_similarity
        )

        paper_details = []

        for position, paper_index in enumerate(indices):

            paper_details.append({
                "title": get_paper_title(
                    papers[paper_index],
                    paper_index
                ),
                "paper": papers[paper_index],
                "similarity_score": round(
                    float(similarity_scores[position]) * 100,
                    2
                )
            })

        clusters.append({
            "cluster_id": int(cluster_id),
            "cluster_title": cluster_title,
            "total_papers": len(indices),
            "papers": paper_details,
            "common_keywords": keywords,
            "average_similarity": round(
                average_similarity * 100,
                2
            ),
            "reason": reason
        })

    return {
        "total_papers": total_papers,
        "total_clusters": len(clusters),
        "clusters": clusters
    }
