from datetime import datetime, timezone
from typing import Optional
from app.database import SessionLocal
from app.models import (
    Department,
    IssueReport,
    Procedure,
    ProcedureStep,
    Staff,
    User,
    UserBookmark,
)
from app.security import hash_password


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
    season_tag: Optional[str] = None,
    is_pinned: bool = False,
) -> Procedure:
    proc = db.query(Procedure).filter(Procedure.title == title).first()
    if proc:
        proc.category = category
        proc.department_id = department_id
        proc.prerequisites = prerequisites
        proc.season_tag = season_tag
        proc.is_pinned = is_pinned
        return proc

    proc = Procedure(
        title=title,
        category=category,
        department_id=department_id,
        prerequisites=prerequisites,
        season_tag=season_tag,
        is_pinned=is_pinned,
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


def get_or_create_user(
    db,
    university_id: str,
    username: str,
    raw_password: str,
    full_name: str,
    role: str = "student",
    is_default_password: bool = True,
) -> User:
    user = db.query(User).filter(User.university_id == university_id).first()
    if user:
        user.username = university_id
        user.full_name = full_name
        user.role = role
        return user

    user = User(
        university_id=university_id,
        username=username,
        full_name=full_name,
        role=role,
        hashed_password=hash_password(raw_password),
        is_default_password=is_default_password,
        is_active=True,
    )
    db.add(user)
    db.flush()
    return user


def get_or_create_report(
    db,
    report_type: str,
    description: str,
    procedure_id: Optional[int] = None,
    staff_id: Optional[int] = None,
    user_id: Optional[int] = None,
    status: str = "open",
    admin_reply: Optional[str] = None,
    replied_at: Optional[datetime] = None,
) -> IssueReport:
    report = (
        db.query(IssueReport)
        .filter(
            IssueReport.procedure_id == procedure_id,
            IssueReport.staff_id == staff_id,
            IssueReport.report_type == report_type,
            IssueReport.description == description,
        )
        .first()
    )
    if report:
        if user_id is not None and report.user_id is None:
            report.user_id = user_id
        if admin_reply is not None:
            report.admin_reply = admin_reply
            if report.replied_at is None:
                report.replied_at = replied_at or datetime.now(timezone.utc)
        return report

    report = IssueReport(
        procedure_id=procedure_id,
        staff_id=staff_id,
        user_id=user_id,
        report_type=report_type,
        description=description,
        status=status,
        admin_reply=admin_reply,
        replied_at=replied_at if admin_reply is not None else None,
    )
    db.add(report)
    db.flush()
    return report


def get_or_create_bookmark(db, user_id: int, procedure_id: int) -> UserBookmark:
    bookmark = (
        db.query(UserBookmark)
        .filter(
            UserBookmark.user_id == user_id,
            UserBookmark.procedure_id == procedure_id,
        )
        .first()
    )
    if bookmark:
        return bookmark

    bookmark = UserBookmark(
        user_id=user_id,
        procedure_id=procedure_id,
    )
    db.add(bookmark)
    db.flush()
    return bookmark


def seed_data():
    db = SessionLocal()
    try:
        dept_edu = get_or_create_department(
            db,
            name="آموزش دانشکده",
            description="رسیدگی به امور ثبت‌نام، انتخاب واحد، نمرات و سوابق تحصیلی",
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
        dept_dining = get_or_create_department(
            db,
            name="امور تغذیه و سلف‌سرویس",
            description="مدیریت کارت تغذیه، رزرو غذا و خدمات سلف دانشجویی",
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
        staff_dining = get_or_create_staff(
            db,
            name="خانم احمدی",
            role="کارشناس امور تغذیه و کارت سلف",
            department_id=dept_dining.id,
            building="ساختمان سلف مرکزی",
            floor="طبقه همکف",
            room_number="5",
            working_hours="شنبه تا چهارشنبه 8:30-14",
            map_coordinates={"lat": 35.7028, "lng": 51.3969},
        )

        proc_dorm = get_or_create_procedure(
            db,
            title="درخواست خوابگاه ترم جدید",
            category="خوابگاه",
            department_id=dept_dorm.id,
            prerequisites={
                "documents": ["کپی کارت ملی", "فرم درخواست پر شده", "فیش واریزی"]
            },
            season_tag="start_of_semester",
            is_pinned=False,
        )
        get_or_create_step(
            db,
            procedure_id=proc_dorm.id,
            step_order=1,
            title="تحویل مدارک و ثبت درخواست اسکان",
            description="مدارک لازم را به کارشناس امور خوابگاه‌ها تحویل دهید تا وضعیت تخصیص اتاق شما بررسی و ثبت شود.",
            staff_id=staff_dorm.id,
        )

        proc_card = get_or_create_procedure(
            db,
            title="صدور المثنی کارت دانشجویی",
            category="کارت دانشجویی",
            department_id=dept_edu.id,
            prerequisites={
                "documents": [
                    "اصل و کپی کارت ملی",
                    "یک قطعه عکس ۳×۴ جدید",
                    "رسید پرداخت هزینه صدور المثنی",
                    "فرم تعهدنامه مفقودی کارت",
                ]
            },
            season_tag="all_year",
            is_pinned=True,
        )
        get_or_create_step(
            db,
            procedure_id=proc_card.id,
            step_order=1,
            title="پرداخت هزینه و دریافت تأییدیه مالی",
            description="هزینه صدور کارت المثنی را از طریق سامانه یا واحد امور مالی پرداخت کرده و رسید آن را مهر کنید.",
            staff_id=staff_finance.id,
        )
        get_or_create_step(
            db,
            procedure_id=proc_card.id,
            step_order=2,
            title="ثبت درخواست و تحویل مدارک به آموزش",
            description="رسید مالی به همراه مدارک هویتی و عکس را به آموزش دانشکده تحویل دهید تا کارت جدید صادر شود.",
            staff_id=staff_edu.id,
        )

        proc_dining = get_or_create_procedure(
            db,
            title="تمدید کارت تغذیه و سلف",
            category="سلف‌سرویس",
            department_id=dept_dining.id,
            prerequisites={
                "documents": [
                    "کارت دانشجویی",
                    "برگه تأییدیه انتخاب واحد ترم جاری",
                ]
            },
            season_tag="start_of_semester",
            is_pinned=False,
        )
        get_or_create_step(
            db,
            procedure_id=proc_dining.id,
            step_order=1,
            title="فعال‌سازی و تمدید اعتبار کارت تغذیه",
            description="با همراه داشتن کارت دانشجویی و برگه انتخاب واحد برای تمدید دسترسی رزرو غذا در ترم جدید مراجعه کنید.",
            staff_id=staff_dining.id,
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
            season_tag="end_of_semester",
            is_pinned=False,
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

        proc_grade = get_or_create_procedure(
            db,
            title="درخواست بررسی مجدد نمره / اعتراض",
            category="امتحانات و نمرات",
            department_id=dept_edu.id,
            prerequisites={
                "documents": [
                    "فرم تکمیل‌شده درخواست بازبینی برگه امتحانی",
                    "پرینت کارنامه موقت ترم جاری",
                    "کارت دانشجویی",
                ]
            },
            season_tag="end_of_semester",
            is_pinned=False,
        )
        get_or_create_step(
            db,
            procedure_id=proc_grade.id,
            step_order=1,
            title="ثبت درخواست بازبینی در آموزش دانشکده",
            description="حداکثر تا ۴۸ ساعت پس از اعلام نمره موقت، فرم درخواست را برای ارجاع به استاد درس به آموزش تحویل دهید.",
            staff_id=staff_edu.id,
        )

        student_user = get_or_create_user(
            db,
            university_id="401123456",
            username="401123456",
            raw_password="0012345678",
            full_name="علی رضایی",
            role="student",
            is_default_password=True,
        )
        get_or_create_user(
            db,
            university_id="100200",
            username="100200",
            raw_password="0098765432",
            full_name="دکتر سارا نادری",
            role="professor",
            is_default_password=True,
        )
        get_or_create_user(
            db,
            university_id="admin01",
            username="admin01",
            raw_password="Admin@1234",
            full_name="مدیر سامانه",
            role="admin",
            is_default_password=False,
        )

        get_or_create_report(
            db,
            staff_id=staff_dorm.id,
            user_id=student_user.id,
            report_type="hours_changed",
            description="این هفته ساعت پاسخ‌گویی خانم کریمی به دلیل ثبت‌نام خوابگاه از ۹ تا ۱۲:۳۰ تغییر کرده است.",
            status="open",
        )
        get_or_create_report(
            db,
            procedure_id=proc_card.id,
            user_id=student_user.id,
            report_type="docs_changed",
            description="علاوه بر مدارک لیست‌شده، پرینت برگه انتخاب واحد ترم جاری هم درخواست می‌شود.",
            status="verified",
            admin_reply="با تشکر از اطلاع‌رسانی، این تغییر توسط آموزش بررسی و تأیید شد.",
            replied_at=datetime.now(timezone.utc),
        )

        get_or_create_bookmark(
            db,
            user_id=student_user.id,
            procedure_id=proc_clearance.id,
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
