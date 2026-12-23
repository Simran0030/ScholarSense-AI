
from fastapi import APIRouter, UploadFile, File, HTTPException
from starlette.concurrency import run_in_threadpool

from app.services.pdf_service import extract_text_from_pdf
from app.services.text_chunking_service import split_text
from app.services.ai_analysis_service import analyze_research_paper


router = APIRouter(
    prefix="/pdf",
    tags=["PDF Research"]
)


@router.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):
    """
    Upload a research paper PDF, extract its text, split it into chunks,
    and generate structured academic insights using cloud AI.
    """

    # 1. Validate the uploaded file
    if file.content_type != "application/pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed."
        )

    # 2. Read the PDF file
    try:
        file_bytes = await file.read()
    finally:
        await file.close()

    if not file_bytes:
        raise HTTPException(
            status_code=400,
            detail="The uploaded PDF is empty."
        )

    # 3. Extract text using the existing PDF service
    try:
        text = await run_in_threadpool(
            extract_text_from_pdf,
            file_bytes
        )
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="Unable to read the PDF file. Please upload a valid PDF."
        ) from exc

    if not text or not text.strip():
        raise HTTPException(
            status_code=400,
            detail=(
                "No text could be extracted. "
                "The PDF may be scanned or image-based."
            )
        )

    # 4. Split the extracted text into chunks
    try:
        chunks = split_text(
            text,
            chunk_size=1500,
            overlap=200
        )
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Failed to split the extracted PDF text."
        ) from exc

    # 5. Generate AI-based research analysis
    try:
        analysis = await run_in_threadpool(
            analyze_research_paper,
            text
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc)
        ) from exc

    except RuntimeError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc)
        ) from exc

    # 6. Return existing fields plus the new analysis
    return {
        "filename": file.filename,
        "text_length": len(text),
        "total_chunks": len(chunks),
        "chunks": chunks[:3],
        "analysis": analysis
    }
