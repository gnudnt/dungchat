# app/main.py - ON-DEMAND MATCHING

"""
Approach: Không lưu trữ clustering results
Mỗi lần match -> Tính toán distance với TẤT CẢ học sinh -> Return top N
"""

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from sklearn.preprocessing import StandardScaler
from sklearn.metrics.pairwise import euclidean_distances
from typing import List
from . import schemas

API_DESCRIPTION = """
API Tìm kiếm Bạn học - On-Demand Matching 💡

**Không cần clustering!**
- So sánh trực tiếp với tất cả học sinh
- Matching dựa trên Euclidean Distance thuần túy
- Đơn giản, không phức tạp
"""

app = FastAPI(
    title="Student Matching API - Simple",
    description=API_DESCRIPTION,
    version="3.0.0"
)

# ===== SIMPLE DATABASE =====
class SimpleStudentDB:
    def __init__(self):
        self.students = pd.DataFrame()
        self.feature_columns = [
            'subject_toan', 'subject_ly', 'subject_hoa', 'subject_sinh',
            'subject_van', 'subject_su', 'subject_dia', 'subject_anh',
            'subject_gdcd', 'subject_tin',
            'day_monday', 'day_tuesday', 'day_wednesday', 'day_thursday',
            'day_friday', 'day_saturday', 'day_sunday',
            'block_morning', 'block_noon', 'block_evening', 'block_night'
        ]
    
    def add_student(self, profile: schemas.StudentProfile) -> str:
        student_id = f"HS{len(self.students) + 1:05d}"
        student_dict = profile.dict()
        student_dict['student_id'] = student_id
        
        new_row = pd.DataFrame([student_dict])
        self.students = pd.concat([self.students, new_row], ignore_index=True)
        
        return student_id
    
    def find_similar(self, profile: schemas.StudentProfile, top_n: int = 5) -> pd.DataFrame:
        """
        Tìm học sinh giống nhất bằng cách:
        1. Tính distance với TẤT CẢ học sinh
        2. Sort và lấy top N
        """
        if len(self.students) == 0:
            raise HTTPException(status_code=404, detail="Chưa có học sinh trong hệ thống")
        
        # Extract features
        profile_dict = profile.dict()
        query_vector = np.array([profile_dict[col] for col in self.feature_columns]).reshape(1, -1)
        
        # Get all student vectors
        all_vectors = self.students[self.feature_columns].values
        
        # Normalize (StandardScaler)
        scaler = StandardScaler()
        all_vectors_scaled = scaler.fit_transform(all_vectors)
        query_vector_scaled = scaler.transform(query_vector)
        
        # Calculate distances
        distances = euclidean_distances(query_vector_scaled, all_vectors_scaled)[0]
        
        # Add to dataframe
        result_df = self.students.copy()
        result_df['distance_score'] = distances
        
        # Sort and return top N
        return result_df.sort_values('distance_score').head(top_n)

db = SimpleStudentDB()


# ===== HELPER =====
def get_available_days(student_data: pd.Series, threshold: int = 7) -> List[str]:
    days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    available = []
    for day in days:
        col_name = f'day_{day}'
        if col_name in student_data.index and student_data[col_name] > threshold:
            available.append(day.capitalize())
    return available


# ===== ENDPOINTS =====

@app.get("/")
def root():
    return {
        "status": "OK",
        "mode": "Simple On-Demand Matching",
        "total_students": len(db.students),
        "description": "Matching bằng Euclidean Distance thuần túy, không cần clustering"
    }


@app.post("/register", tags=["Students"])
def register(profile: schemas.StudentProfile):
    """Đăng ký học sinh mới"""
    student_id = db.add_student(profile)
    return {
        "message": "Đăng ký thành công!",
        "student_id": student_id,
        "total_students": len(db.students)
    }


@app.post("/match", response_model=schemas.MatchingResponse, tags=["Matching"])
def match(profile: schemas.StudentProfile, top_n: int = 5):
    """
    Tìm bạn học giống nhất.
    
    **Không cần clustering!**
    Chỉ đơn giản tính distance với tất cả học sinh.
    """
    try:
        matched_df = db.find_similar(profile, top_n)
        
        if matched_df.empty:
            raise HTTPException(status_code=404, detail="Không tìm thấy ai")
        
        # Build response
        matched_partners = []
        for idx, (_, partner) in enumerate(matched_df.iterrows(), start=1):
            matched_partners.append(schemas.MatchedPartner(
                rank=idx,
                student_id=partner['student_id'],
                name=partner['name'],
                school=partner['school'],
                grade=partner['grade'],
                gpa=float(partner['gpa']),
                subject_selected=partner['subject_selected'],
                similarity_score=float(partner['distance_score']),
                is_subject_match=(partner['subject_selected'] == profile.subject_selected),
                available_days=get_available_days(partner),
                email=partner['email'],
                phone=partner['phone']
            ))
        
        return schemas.MatchingResponse(
            query_student={
                "name": profile.name,
                "subject": profile.subject_selected,
                "available_days": get_available_days(pd.Series(profile.dict()))
            },
            cluster_id=-1,  # Không có cluster
            total_candidates=len(db.students),
            matched_partners=matched_partners,
            message=f"Tìm thấy {len(matched_partners)} bạn học phù hợp!"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/students")
def list_students():
    """Xem tất cả học sinh"""
    if len(db.students) == 0:
        return {"students": []}
    
    return {
        "total": len(db.students),
        "students": db.students[['student_id', 'name', 'subject_selected', 'gpa']].to_dict('records')
    }


@app.delete("/reset")
def reset():
    """Reset database"""
    global db
    db = SimpleStudentDB()
    return {"message": "Reset thành công!"}