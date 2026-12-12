from fastapi import APIRouter, Depends, File, Form, UploadFile, HTTPException, status, BackgroundTasks
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session
from pathlib import Path
from app import models, schemas
from app.database import get_db
from app.deps import get_current_user_id, oauth2
from datetime import datetime
import shutil, os, requests


UPLOAD_DIR = "app/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


router = APIRouter()
AI_AGENT_SERVICE_URL = os.getenv("AI_AGENT_SERVICE_URL")


def notify_ai_agent_in_background(record_id: int, token: str, user_id: int):
    try:
        requests.post(
            f"{AI_AGENT_SERVICE_URL}/process/{record_id}",
            headers={"Authorization": f"Bearer {token}"},
            params={"requester_id": user_id},
            timeout=10 
        )
    except Exception as e:
        print(f"Failed to notify AI agent for record {record_id}: {e}")


def notify_delete_in_background(record_id: int, token: str, user_id: int, is_edit: bool = False):
    try:
        requests.delete(
            f"{AI_AGENT_SERVICE_URL}/delete/{record_id}?is_edit={str(is_edit).lower()}",
            headers={"Authorization": f"Bearer {token}"},
            params={"requester_id": user_id},
            timeout=10
        )
    except Exception as e:
        print(f"Failed to notify AI agent for deletion of record {record_id}: {e}")



@router.post("/create", response_model=schemas.HealthRecordResponse)
async def create_record(
    background_tasks: BackgroundTasks,
    title: str = Form(...),
    record_type: str = Form(...),
    date: str = Form(...),
    tags: str = Form(None),
    description: str = Form(None),
    file: UploadFile = File(None),
    file_type: str = Form(None),
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
    token: str = Depends(oauth2)
):
    
    # Save file if uploaded
    file_path = None

    if file:
        if file.content_type not in ["application/pdf", "image/jpeg", "image/png"]:
            raise HTTPException(status_code=400, detail="File type not supported")
        # if file.size and file.size > 10 * 1024 * 1024:
        #     raise HTTPException(status_code=400, detail="File too large (max 10MB)")

        file_path = os.path.join(UPLOAD_DIR, f"{datetime.utcnow().timestamp()}_{file.filename}")
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

    # Save to DB
    db_record = models.HealthRecord(
        title=title,
        record_type=record_type,
        date=datetime.strptime(date, "%Y-%m-%d").date(),
        tags=tags,
        description=description,
        file_path=file_path,
        file_type=file_type,
        user_id=user_id,
        # Mark as processing so the frontend shows a spinner while the AI pipeline runs
        processing_status="processing" if file else "idle",
    )
    db.add(db_record)
    db.commit()
    db.refresh(db_record)

    if file:
        try:
            requests.patch(f"{AI_AGENT_SERVICE_URL}/process-lock/{user_id}?is_processing=true", timeout=3)
        except Exception as e:
            print(f"Failed to lock profile: {e}")

        # Notify AI agent service — this kicks off OCR → chunk → summary pipeline
        background_tasks.add_task(
            notify_ai_agent_in_background, 
            record_id=db_record.id, 
            token=token, 
            user_id=user_id
        )

    return db_record


@router.post("/upload")
def upload_file(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
    token: str = Depends(oauth2)
):
        file_path = None

        if file:
            if file.content_type not in ["application/pdf", "image/jpeg", "image/png"]:
                raise HTTPException(status_code=400, detail="File type not supported")

            file_path = os.path.join(UPLOAD_DIR, f"{datetime.utcnow().timestamp()}_{file.filename}")
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)


            # Save to DB
            db_record = models.HealthRecord(
                title=None,
                record_type=None,
                date=None,
                tags=None,
                description=None,
                file_path=file_path,
                file_type=file.content_type,
                user_id=user_id
            )
            db.add(db_record)
            db.commit()
            db.refresh(db_record)

            #process the record with AI agentttt service
            requests.post(
                f"{AI_AGENT_SERVICE_URL}/process/{db_record.id}",
                headers={"Authorization": f"Bearer {token}"},
                params={"requester_id": user_id},
            )

            # Call AI agent service to classify the record
            respond = requests.post(
                f"{AI_AGENT_SERVICE_URL}/classify/{db_record.id}",
                headers={"Authorization": f"Bearer {token}"},
                params={"requester_id": user_id},
            )

            try:
                respond = respond.json()
            except Exception:
                respond = respond.text  # fallback

            return {"status": "Successful", "response": respond, "db_record": db_record}





@router.get("/", response_model=list[schemas.HealthRecordResponse])
def get_user_records(user_id: int = Depends(get_current_user_id), 
                     db: Session = Depends(get_db)):
    return db.query(models.HealthRecord).filter(models.HealthRecord.user_id == user_id).all()


#call ai agent service to delete chunk and nuke summary when a record is deleted
@router.delete("/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_record(
    record_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
    token: str = Depends(oauth2)
):
    # Find record
    record = (
        db.query(models.HealthRecord)
        .filter(models.HealthRecord.id == record_id, models.HealthRecord.user_id == user_id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")

    # Delete file from storage if exists
    if record.file_path and os.path.exists(record.file_path):
        os.remove(record.file_path)

    # Delete record from DB
    db.delete(record)
    db.commit()

    #notify AI agent service to delete associated data
    background_tasks.add_task(notify_delete_in_background, record_id, token, user_id)

    return {"detail": "Record deleted"}


# ============================================================
# INTERNAL ENDPOINT — called by AI Agent Service (no user token)
# ============================================================

@router.patch("/internal/{record_id}/ai-summary")
def save_record_ai_summary(
    record_id: int,
    data: schemas.RecordAISummaryUpdate,
    db: Session = Depends(get_db)
):
    """Called by the AI Agent after generating a per-record summary."""
    record = db.query(models.HealthRecord).filter(models.HealthRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    record.ai_summary = data.summary
    record.processing_status = data.status
    if data.tags is not None:
        if record.tags:
            existing_tags = [t.strip() for t in record.tags.split(",") if t.strip()]
            if data.tags not in existing_tags:
                existing_tags.append(data.tags)
                record.tags = ",".join(existing_tags)
        else:
            record.tags = data.tags
    db.commit()
    return {"status": "ok"}


@router.get("/file/{record_id}")
def get_record_file(
    record_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    record = (
        db.query(models.HealthRecord)
        .filter(models.HealthRecord.id == record_id, models.HealthRecord.user_id == user_id)
        .first()
    )
    if not record or not record.file_path:
        raise HTTPException(status_code=404, detail="File not found")
    
    def iterfile():
        with open(record.file_path, mode="rb") as f:
            yield from f

    return StreamingResponse(
        iterfile(),
        media_type=record.file_type,
        headers={"Access-Control-Allow-Origin": "http://localhost:5173"}
    )


@router.patch("/edit/{record_id}", response_model=schemas.HealthRecordResponse)
def edit_record(
    record_id: int,
    background_tasks: BackgroundTasks,
    title: str = Form(None),
    record_type: str = Form(None),
    date: str = Form(None),
    tags: str = Form(None),
    description: str = Form(None),
    file: UploadFile = File(None),
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
    token: str = Depends(oauth2)
):
    record = (
        db.query(models.HealthRecord)
        .filter(models.HealthRecord.id == record_id, models.HealthRecord.user_id == user_id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")

    # Update text fields
    if title: record.title = title
    if record_type: record.record_type = record_type
    if date: record.date = date
    if tags: record.tags = tags
    if description: record.description = description

    # Handle file update
    if file:
        print(file.content_type)  # Uncomment for debugging
        if file.content_type not in ["application/pdf", "image/jpeg", "image/png"]:
            raise HTTPException(status_code=400, detail="File type not supported")

        # Delete old file if exists
        if record.file_path and os.path.exists(record.file_path):
            os.remove(record.file_path)

        #notify AI agent service to delete old file data
        background_tasks.add_task(notify_delete_in_background, record_id, token, user_id, True)

        # Save new file
        file_path = os.path.join(UPLOAD_DIR, f"{datetime.utcnow().timestamp()}_{file.filename}")
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        record.file_path = file_path
        record.file_type = file.content_type
        # Reset AI summary so it regenerates for the new file
        record.ai_summary = None
        record.processing_status = "processing"

    db.commit()
    db.refresh(record)

    # Notify AI agent service to reprocess the record
    if file:
        #Lock the profile immediately to prevent any AI queries with the outdated data while we reprocess
        try:
            requests.patch(f"{AI_AGENT_SERVICE_URL}/process-lock/{user_id}?is_processing=true", timeout=3)
        except Exception as e:
            print(f"Failed to lock profile: {e}")

        background_tasks.add_task(
            notify_ai_agent_in_background, 
            record_id=record.id, 
            token=token, 
            user_id=user_id
        )
    return record   




@router.get("/{record_id}", response_model=schemas.HealthRecordResponse)
def get_record_by_id(
    record_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    record = (
        db.query(models.HealthRecord)
        .filter(models.HealthRecord.id == record_id, models.HealthRecord.user_id == user_id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    return record

