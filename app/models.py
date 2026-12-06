from sqlalchemy import Column, Integer, String, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.database import Base


class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    description = Column(String)

    staff = relationship("Staff", back_populates="department")
    procedures = relationship("Procedure", back_populates="department")


class Staff(Base):
    __tablename__ = "staff"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    role = Column(String)
    department_id = Column(Integer, ForeignKey("departments.id"))
    building = Column(String)
    room_number = Column(String)
    working_hours = Column(String)

    department = relationship("Department", back_populates="staff")


class Procedure(Base):
    __tablename__ = "procedures"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True, nullable=False)
    category = Column(String, index=True)
    prerequisites = Column(JSON)
    department_id = Column(Integer, ForeignKey("departments.id"))

    department = relationship("Department", back_populates="procedures")
