import hashlib
import math
from dataclasses import dataclass
from typing import Dict, List

from sqlalchemy.orm import Session, joinedload, selectinload

from app import models
from app.config import settings
from app.services.ai.base import BaseAIProvider

SEASON_LABELS_FA: Dict[str, str] = {
    "start_of_semester": "شروع ترم",
    "end_of_semester": "پایان ترم",
    "all_year": "در تمام طول سال",
}


@dataclass(frozen=True)
class RetrievedProcedure:
    procedure: models.Procedure
    score: float


def compute_content_hash(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def build_procedure_document(procedure: models.Procedure) -> str:
    lines: List[str] = [f"عنوان رویه: {procedure.title}"]

    if procedure.category:
        lines.append(f"دسته‌بندی: {procedure.category}")

    if procedure.department:
        lines.append(f"واحد مسئول: {procedure.department.name}")
        if procedure.department.description:
            lines.append(f"توضیحات واحد مسئول: {procedure.department.description}")

    if procedure.season_tag:
        season_label = SEASON_LABELS_FA.get(
            procedure.season_tag,
            procedure.season_tag,
        )
        lines.append(f"زمان پرکاربرد (فصل): {season_label}")

    prerequisites = procedure.prerequisites or {}
    documents = (
        prerequisites.get("documents", []) if isinstance(prerequisites, dict) else []
    )
    if documents:
        lines.append("مدارک و پیش‌نیازهای لازم:")
        for doc in documents:
            lines.append(f"- {doc}")

    sorted_steps = sorted(
        procedure.steps or [],
        key=lambda step: (step.step_order, step.id or 0),
    )
    if sorted_steps:
        lines.append("مراحل انجام کار و اطلاعات مراجعه:")
        for step in sorted_steps:
            lines.append(f"مرحله {step.step_order}: {step.title}")
            if step.description:
                lines.append(f"توضیحات مرحله: {step.description}")

            staff = step.staff
            if staff:
                staff_parts: List[str] = [f"مسئول: {staff.name}"]
                if staff.role:
                    staff_parts.append(f"سمت: {staff.role}")
                if staff.building:
                    staff_parts.append(f"ساختمان: {staff.building}")
                if staff.floor:
                    staff_parts.append(f"طبقه: {staff.floor}")
                if staff.room_number:
                    staff_parts.append(f"شماره اتاق: {staff.room_number}")
                if staff.working_hours:
                    staff_parts.append(f"ساعت کاری: {staff.working_hours}")
                lines.append(" | ".join(staff_parts))

    return "\n".join(lines)


def sync_procedure_embeddings(
    db: Session,
    ai_provider: BaseAIProvider,
    force: bool = False,
) -> Dict[str, int]:
    procedures = (
        db.query(models.Procedure)
        .options(
            joinedload(models.Procedure.department),
            selectinload(models.Procedure.steps).joinedload(models.ProcedureStep.staff),
            joinedload(models.Procedure.embedding),
        )
        .order_by(models.Procedure.id.asc())
        .all()
    )

    indexed = 0
    updated = 0
    skipped = 0

    try:
        for procedure in procedures:
            searchable_text = build_procedure_document(procedure)
            content_hash = compute_content_hash(searchable_text)
            existing = procedure.embedding

            is_up_to_date = (
                not force
                and existing is not None
                and existing.content_hash == content_hash
                and existing.embedding_model == settings.ai_embedding_model
                and existing.embedding_dimensions == settings.ai_embedding_dimensions
            )
            if is_up_to_date:
                skipped += 1
                continue

            vector = ai_provider.embed_text(searchable_text, task_type="document")

            if existing is None:
                record = models.ProcedureEmbedding(
                    procedure_id=procedure.id,
                    searchable_text=searchable_text,
                    content_hash=content_hash,
                    embedding_model=settings.ai_embedding_model,
                    embedding_dimensions=len(vector),
                    embedding_vector=vector,
                )
                db.add(record)
                indexed += 1
            else:
                existing.searchable_text = searchable_text
                existing.content_hash = content_hash
                existing.embedding_model = settings.ai_embedding_model
                existing.embedding_dimensions = len(vector)
                existing.embedding_vector = vector
                updated += 1

        db.commit()
    except Exception:
        db.rollback()
        raise

    return {
        "indexed": indexed,
        "updated": updated,
        "skipped": skipped,
        "total": len(procedures),
    }


def cosine_similarity(vec_a: List[float], vec_b: List[float]) -> float:
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 0.0

    dot_product = sum(a * b for a, b in zip(vec_a, vec_b))
    norm_a = math.sqrt(sum(a * a for a in vec_a))
    norm_b = math.sqrt(sum(b * b for b in vec_b))

    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0

    return dot_product / (norm_a * norm_b)


def retrieve_relevant_procedures(
    db: Session,
    query: str,
    ai_provider: BaseAIProvider,
    top_k: int = 3,
    min_score: float = 0.35,
) -> List[RetrievedProcedure]:
    cleaned_query = (query or "").strip()
    if not cleaned_query or top_k <= 0:
        return []

    query_vector = ai_provider.embed_text(cleaned_query, task_type="query")

    records = (
        db.query(models.ProcedureEmbedding)
        .options(
            joinedload(models.ProcedureEmbedding.procedure).joinedload(
                models.Procedure.department
            ),
            joinedload(models.ProcedureEmbedding.procedure)
            .selectinload(models.Procedure.steps)
            .joinedload(models.ProcedureStep.staff),
        )
        .filter(
            models.ProcedureEmbedding.embedding_model == settings.ai_embedding_model
        )
        .all()
    )

    matches: List[RetrievedProcedure] = []
    for record in records:
        if record.procedure is None:
            continue

        score = cosine_similarity(query_vector, record.embedding_vector)
        if score >= min_score:
            matches.append(
                RetrievedProcedure(
                    procedure=record.procedure,
                    score=score,
                )
            )

    matches.sort(key=lambda item: (-item.score, item.procedure.id))
    return matches[:top_k]
