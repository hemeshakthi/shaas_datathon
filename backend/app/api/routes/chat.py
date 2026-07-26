from typing import List, Optional

from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import ChatSession, Officer
from app.db.session import get_db
from app.services.chat_service import get_history, process_chat

router = APIRouter(tags=["chat"], dependencies=[Depends(get_current_user)])


class ChatRequest(BaseModel):
    question: str
    session_id: Optional[int] = None
    case_id: int = 1  # seeds a brand-new session's active case; ignored otherwise


class ChatResponse(BaseModel):
    response: str
    session_id: int
    engine: str


@router.post("/chat", response_model=ChatResponse)
def chat(
    request: ChatRequest,
    db: Session = Depends(get_db),
    current_user: Officer = Depends(get_current_user),
):
    result = process_chat(db, current_user, request.question, request.session_id)
    return ChatResponse(**result)


@router.get("/chat/sessions/{session_id}/history")
def chat_history(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: Officer = Depends(get_current_user),
) -> List[dict]:
    session = db.query(ChatSession).filter(
        ChatSession.id == session_id, ChatSession.officer_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")
    return get_history(db, session_id)
