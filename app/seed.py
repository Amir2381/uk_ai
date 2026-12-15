from app.database import SessionLocal
from app.models import Department, Staff, Procedure, ProcedureStep


def get_or_create_department(db, name: str, description: str) -> Department:
    dept = db.query(Department).filter(Department.name == name).first()
    if dept:
        dept.description = description
        return dept

    dept = Department(name=name, description=description)
    db.add(dept)
    db.flush()
    return dept


def get_or_create_staff(
    db,
    name: str,
    role: str,
    department_id: int,
    building: str,
    floor: str,
    room_number: str,
    working_hours: str,
    map_coordinates: dict,
) -> Staff:
    staff = (
        db.query(Staff)
        .filter(Staff.name == name, Staff.department_id == department_id)
        .first()
    )
    if staff:
        staff.role = role
        staff.building = building
        staff.floor = floor
        staff.room_number = room_number
        staff.working_hours = working_hours
        staff.map_coordinates = map_coordinates
        return staff

    staff = Staff(
        name=name,
        role=role,
        department_id=department_id,
        building=building,
        floor=floor,
        room_number=room_number,
        working_hours=working_hours,
        map_coordinates=map_coordinates,
    )
    db.add(staff)
    db.flush()
    return staff


def get_or_create_procedure(
    db,
    title: str,
    category: str,
    department_id: int,
    prerequisites: dict,
) -> Procedure:
    proc = db.query(Procedure).filter(Procedure.title == title).first()
    if proc:
        proc.category = category
        proc.department_id = department_id
        proc.prerequisites = prerequisites
        return proc

    proc = Procedure(
        title=title,
        category=category,
        department_id=department_id,
        prerequisites=prerequisites,
    )
    db.add(proc)
    db.flush()
    return proc


def get_or_create_step(
    db,
    procedure_id: int,
    step_order: int,
    title: str,
    description: str,
    staff_id: int,
) -> ProcedureStep:
    step = (
        db.query(ProcedureStep)
        .filter(
            ProcedureStep.procedure_id == procedure_id,
            ProcedureStep.step_order == step_order,
        )
        .first()
    )
    if step:
        step.title = title
        step.description = description
        step.staff_id = staff_id
        return step

    step = ProcedureStep(
        procedure_id=procedure_id,
        step_order=step_order,
        title=title,
        description=description,
        staff_id=staff_id,
    )
    db.add(step)
    return step


def seed_data():
    db = SessionLocal()
    try:
        dept_edu = get_or_create_department(
            db,
            name="آموزش دانشکده",
            description="رسیدگی به امور ثبت‌نام، انتخاب واحد و سوابق تحصیلی",
        )
        dept_dorm = get_or_create_department(
            db,
            name="امور خوابگاه‌ها",
            description="مدیریت اسکان، تحویل اتاق و تسویه خوابگاه دانشجویان",
        )
        dept_finance = get_or_create_department(
            db,
            name="امور مالی",
            description="رسیدگی به شهریه، وام دانشجویی و تسویه‌حساب مالی",
        )

        staff_edu = get_or_create_staff(
            db,
            name="آقای محمدی",
            role="مسئول ثبت‌نام و امور آموزشی",
            department_id=dept_edu.id,
            building="ساختمان مرکزی",
            floor="طبقه اول",
            room_number="102",
            working_hours="شنبه تا چهارشنبه 8-14",
            map_coordinates={"lat": 35.7025, "lng": 51.3958},
        )
        staff_dorm = get_or_create_staff(
            db,
            name="خانم کریمی",
            role="کارشناس اسکان و امور خوابگاه‌ها",
            department_id=dept_dorm.id,
            building="ساختمان معاونت دانشجویی",
            floor="طبقه همکف",
            room_number="14",
            working_hours="شنبه تا چهارشنبه 8-13:30",
            map_coordinates={"lat": 35.7031, "lng": 51.3964},
        )
        staff_finance = get_or_create_staff(
            db,
            name="آقای رضایی",
            role="کارشناس امور مالی و شهریه",
            department_id=dept_finance.id,
            building="ساختمان اداری",
            floor="طبقه دوم",
            room_number="205",
            working_hours="شنبه تا سه‌شنبه 8:30-13",
            map_coordinates={"lat": 35.7019, "lng": 51.3949},
        )

        proc_dorm = get_or_create_procedure(
            db,
            title="درخواست خوابگاه ترم جدید",
            category="خوابگاه",
            department_id=dept_dorm.id,
            prerequisites={
                "documents": ["کپی کارت ملی", "فرم درخواست پر شده", "فیش واریزی"]
            },
        )
        get_or_create_step(
            db,
            procedure_id=proc_dorm.id,
            step_order=1,
            title="تحویل مدارک و ثبت درخواست اسکان",
            description="مدارک لازم را به کارشناس امور خوابگاه‌ها تحویل دهید تا وضعیت تخصیص اتاق شما بررسی و ثبت شود.",
            staff_id=staff_dorm.id,
        )

        proc_clearance = get_or_create_procedure(
            db,
            title="تسویه‌حساب فارغ‌التحصیلی",
            category="فارغ‌التحصیلی",
            department_id=dept_edu.id,
            prerequisites={
                "documents": [
                    "کارت دانشجویی",
                    "فرم تسویه‌حساب تکمیل‌شده",
                    "دو قطعه عکس ۳×۴",
                    "رسید تحویل کلید خوابگاه (برای دانشجویان خوابگاهی)",
                ]
            },
        )
        get_or_create_step(
            db,
            procedure_id=proc_clearance.id,
            step_order=1,
            title="تأییدیه تسویه خوابگاه",
            description="جهت بررسی عدم بدهی خوابگاهی و ثبت تحویل اتاق به امور خوابگاه‌ها مراجعه کنید.",
            staff_id=staff_dorm.id,
        )
        get_or_create_step(
            db,
            procedure_id=proc_clearance.id,
            step_order=2,
            title="تسویه‌حساب مالی و صندوق رفاه",
            description="پس از دریافت مهر خوابگاه، برای بررسی وضعیت شهریه و وام‌های دانشجویی به امور مالی مراجعه کنید.",
            staff_id=staff_finance.id,
        )
        get_or_create_step(
            db,
            procedure_id=proc_clearance.id,
            step_order=3,
            title="تحویل نهایی پرونده و صدور گواهی موقت",
            description="فرم مهرشده را به همراه کارت دانشجویی به آموزش دانشکده تحویل دهید تا پرونده فارغ‌التحصیلی بسته شود.",
            staff_id=staff_edu.id,
        )

        db.commit()
        print("Mock data seeded successfully (without duplicates)!")
    except Exception as e:
        db.rollback()
        print(f"Error while seeding data: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_data()
