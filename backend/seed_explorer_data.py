import asyncio
import random
import uuid
from datetime import datetime
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select

from app.models.user import User, UserRole
from app.models.student import Student
from app.config import settings

# Sample Data Pools
BRANCHES = ["CSE", "ECE", "IT", "ME", "CE", "EEE", "AI&ML", "DS"]
COURSES = ["B.Tech", "M.Tech"]
SKILLS_POOL = [
    "Python", "Java", "C++", "JavaScript", "React", "Node.js", "Express", 
    "MongoDB", "SQL", "PostgreSQL", "AWS", "Docker", "Kubernetes", 
    "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "NLP",
    "Computer Vision", "Data Analysis", "Pandas", "NumPy", "Git", "Linux"
]
PROJECT_DOMAINS = [
    "Web Development", "App Development", "Machine Learning", "Cloud Computing", 
    "Blockchain", "IoT", "Cybersecurity", "Data Science"
]
CITIES = ["Delhi", "Mumbai", "Bangalore", "Hyderabad", "Chennai", "Pune"]

def generate_random_student(index: int):
    # Deterministic randomness based on index for reproducibility if needed, but we used random
    
    branch = random.choice(BRANCHES)
    course = random.choice(COURSES)
    year = random.choice([3, 4]) if course == "B.Tech" else random.choice([1, 2])
    
    # Generate Skills (3 to 8 skills)
    num_skills = random.randint(3, 8)
    student_skills_names = random.sample(SKILLS_POOL, num_skills)
    student_skills = [
        {"id": str(uuid.uuid4()), "name": s, "proficiency": random.choice(["Beginner", "Intermediate", "Advanced"])}
        for s in student_skills_names
    ]
    
    # Generate Projects (0 to 3)
    num_projects = random.randint(0, 3)
    projects = []
    for _ in range(num_projects):
        domain = random.choice(PROJECT_DOMAINS)
        projects.append({
            "id": str(uuid.uuid4()),
            "title": f"{domain} Project {random.randint(1, 99)}",
            "domain": domain,
            "description": "A dummy project description for testing search functionality.",
            "tech_stack": random.sample(SKILLS_POOL, random.randint(2, 4))
        })
        
    # Generate Internships (0 to 2)
    num_internships = random.randint(0, 2)
    internships = []
    has_internship = num_internships > 0
    for _ in range(num_internships):
        internships.append({
            "id": str(uuid.uuid4()),
            "company": f"Tech Corp {random.randint(1, 100)}",
            "role": "SDE Intern",
            "duration": f"{random.randint(2, 6)} months"
        })
        
    # Academic
    cgpa = round(random.uniform(6.0, 9.8), 2)
    tenth = round(random.uniform(60.0, 98.0), 2)
    twelfth = round(random.uniform(60.0, 98.0), 2)
    
    reg_no = f"TEST_2024_{index:04d}"
    first_name = f"Student{index}"
    last_name = "Test"
    
    return {
        "reg_no": reg_no,
        "name": f"{first_name} {last_name}",
        "email": f"test.student{index}@example.com",
        "branch": branch,
        "course": course,
        "year": year,
        "cgpa": cgpa,
        "education_10th": {"percentage": tenth, "board": "CBSE"},
        "education_12th": {"percentage": twelfth, "board": "CBSE"},
        "skills": student_skills,
        "projects": projects,
        "internships": internships,
        "gender": random.choice(["Male", "Female"]),
        "phone": f"98765{index:05d}",
        "city": random.choice(CITIES)
    }

async def seed_data():
    print("Initializing DB connection...")
    engine = create_async_engine(settings.DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    async with async_session() as session:
        print("Checking for existing TEST students...")
        # Optional: Clear existing test data
        # await session.execute("DELETE FROM students WHERE registration_number LIKE 'TEST_%'")
        # await session.commit()
        
        print("Generating 50 random students...")
        new_students = []
        new_users = []
        
        for i in range(1, 51):
            data = generate_random_student(i)
            
            # Check if user exists
            existing_user = await session.execute(
                select(User).where(User.email == data["email"])
            )
            if existing_user.scalar_one_or_none():
                print(f"Skipping {data['email']} - already exists")
                continue
                
            # Create User
            user = User(
                email=data["email"],
                password_hash="dummy_hash_for_testing",
                role=UserRole.STUDENT,
                is_active=True,
                is_verified=True
            )
            session.add(user)
            await session.flush() # Get ID
            
            # Create Student
            student = Student(
                user_id=user.id,
                registration_number=data["reg_no"],
                name=data["name"],
                course=data["course"],
                branch=data["branch"],
                year=data["year"],
                batch="2024-2028",
                email=data["email"],
                phone=data["phone"],
                cgpa=data["cgpa"],
                education_10th=data["education_10th"],
                education_12th=data["education_12th"],
                skills=data["skills"],
                projects=data["projects"],
                internships=data["internships"],
                gender=data["gender"]
            )
            session.add(student)
            
        print("Committing to DB...")
        await session.commit()
        print("Done! Seeded mock data.")

if __name__ == "__main__":
    asyncio.run(seed_data())
