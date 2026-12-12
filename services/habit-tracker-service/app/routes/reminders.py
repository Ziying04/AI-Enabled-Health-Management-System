from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.deps import get_current_user_id
from app import models
from datetime import date

router = APIRouter()

@router.get("/")
def get_daily_reminders(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user_id)
):
    today = date.today().isoformat()
    reminders = []

    # 1. Check Medications
    active_meds = db.query(models.Medication).filter(
        models.Medication.user_id == user_id,
        models.Medication.is_active == True
    ).all()

    if active_meds:
        med_ids = [m.id for m in active_meds]
        med_logs = db.query(models.MedicationLog).filter(
            models.MedicationLog.medication_id.in_(med_ids),
            models.MedicationLog.date == today
        ).all()
        
        log_dict = {log.medication_id: log for log in med_logs}

        for med in active_meds:
            log = log_dict.get(med.id)
            # Pending if no log, or if log exists but not taken/skipped
            if not log or (not log.taken and not log.skipped):
                reminders.append({
                    "id": f"med_{med.id}",
                    "title": "Medication Reminder",
                    "message": f"Don't forget to take {med.name} ({med.dosage}) today.",
                    "type": "warning",
                    "actionUrl": "/habittracker/medications",
                    "actionLabel": "Take Now"
                })

    # 2. Check Habits
    habit_templates = db.query(models.HabitTemplate).filter(
        models.HabitTemplate.user_id == user_id
    ).all()

    if habit_templates:
        template_ids = [t.id for t in habit_templates]
        habit_logs = db.query(models.HabitLog).filter(
            models.HabitLog.habit_id.in_(template_ids),
            models.HabitLog.date == today
        ).all()

        habit_log_dict = {log.habit_id: log for log in habit_logs}

        for habit in habit_templates:
            log = habit_log_dict.get(habit.id)
            current_val = log.value if log else 0
            
            # Pending if not reached target
            if current_val < habit.target_value:
                reminders.append({
                    "id": f"habit_{habit.id}",
                    "title": "Habit Reminder",
                    "message": f"Reminder to complete your habit: {habit.name}",
                    "type": "info",
                    "actionUrl": "/habittracker",
                    "actionLabel": "Log Habit"
                })

    return reminders
