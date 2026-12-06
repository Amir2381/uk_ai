from app.database import SessionLocal
from app.models import Department, Staff, Procedure


def seed_data():
    db = SessionLocal()

    if db.query(Department).first():
        print("Data already exists. Skipping seed.")
        db.close()
        return

    dept_edu = Department(
        name="آموزش دانشکده", description="رسیدگی به امور ثبت‌نام و انتخاب واحد"
    )
    dept_dorm = Department(name="امور خوابگاه‌ها", description="مدیریت اسکان دانشجویان")

    db.add_all([dept_edu, dept_dorm])
    db.commit()

    staff1 = Staff(
        name="آقای محمدی",
        role="مسئول ثبت‌نام",
        department_id=dept_edu.id,
        building="ساختمان مرکزی",
        room_number="102",
        working_hours="شنبه تا چهارشنبه 8-14",
    )
    db.add(staff1)

    proc1 = Procedure(
        title="درخواست خوابگاه ترم جدید",
        category="خوابگاه",
        department_id=dept_dorm.id,
        prerequisites={
            "documents": ["کپی کارت ملی", "فرم درخواست پر شده", "فیش واریزی"]
        },
    )
    db.add(proc1)

    db.commit()
    db.close()
    print("Mock data seeded successfully!")


if __name__ == "__main__":
    seed_data()
