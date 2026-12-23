from fastapi import APIRouter

from app.services.arxiv_service import (
    search_papers
)


router = APIRouter(
    prefix="/papers",
    tags=["Research Papers"]
)


@router.get("/")
def get_papers(topic: str):

    return search_papers(
        topic
    )