from __future__ import annotations

import json
from pathlib import Path
from typing import Literal

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

app = FastAPI(title="Government Scholarship Recommendation API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_PATH = Path(__file__).resolve().parent / "scholarships.json"


class UserProfile(BaseModel):
    gpa: float = Field(ge=0.0, le=10.0, description="Scale 0–10 (Indian CGPA-style)")
    annual_family_income: int = Field(ge=0)
    category: Literal["General", "OBC", "SC", "ST"]
    gender: Literal["Male", "Female", "Other"]
    current_degree: Literal["UG", "PG", "PhD"]

    @field_validator("gpa")
    @classmethod
    def gpa_finite_scale(cls, value: float) -> float:
        if value != value:  # NaN
            raise ValueError("GPA must be a valid number")
        if value < 0 or value > 10:
            raise ValueError("GPA must be between 0 and 10")
        return round(value, 2)


class ScholarshipRecommendation(BaseModel):
    id: str
    name: str
    provider: str
    description: str
    link: str
    match_score: float
    match_percentage: int
    reasons: list[str]


def load_scholarships() -> list[dict]:
    with DATA_PATH.open("r", encoding="utf-8") as file:
        return json.load(file)


def score_scholarship(user: UserProfile, scholarship: dict) -> tuple[float, list[str]]:
    # Weighted scoring (acts as local vector-like retrieval mock)
    weights = {"gpa": 0.35, "income": 0.25, "category": 0.15, "gender": 0.1, "degree": 0.15}
    score = 0.0
    reasons: list[str] = []

    min_gpa = scholarship["min_gpa"]
    gpa_ratio = min(user.gpa / min_gpa, 1.2) if min_gpa > 0 else 1.0
    gpa_points = max(0.0, min(gpa_ratio, 1.0)) * weights["gpa"]
    score += gpa_points
    if user.gpa >= min_gpa:
        reasons.append(f"GPA {user.gpa} meets required {min_gpa}")
    else:
        reasons.append(f"GPA {user.gpa} is below required {min_gpa}")

    max_income = scholarship["max_income"]
    if user.annual_family_income <= max_income:
        score += weights["income"]
        reasons.append(f"Income within limit \u20b9{max_income:,}")
    else:
        diff_ratio = max_income / user.annual_family_income
        score += max(0.0, diff_ratio) * (weights["income"] * 0.5)
        reasons.append(f"Income exceeds limit \u20b9{max_income:,}")

    if user.category in scholarship["allowed_categories"]:
        score += weights["category"]
        reasons.append(f"Category {user.category} is eligible")
    else:
        reasons.append(f"Category {user.category} is not in target categories")

    if user.gender in scholarship["allowed_genders"]:
        score += weights["gender"]
        reasons.append(f"Gender criterion matched ({user.gender})")
    else:
        reasons.append("Gender criterion does not match")

    if user.current_degree in scholarship["allowed_degrees"]:
        score += weights["degree"]
        reasons.append(f"Degree {user.current_degree} supported")
    else:
        reasons.append(f"Degree {user.current_degree} not targeted")

    return min(score, 1.0), reasons


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/recommendations", response_model=list[ScholarshipRecommendation])
def get_recommendations(user: UserProfile) -> list[ScholarshipRecommendation]:
    scholarships = load_scholarships()
    ranked: list[ScholarshipRecommendation] = []

    for scholarship in scholarships:
        score, reasons = score_scholarship(user, scholarship)
        ranked.append(
            ScholarshipRecommendation(
                id=scholarship["id"],
                name=scholarship["name"],
                provider=scholarship["provider"],
                description=scholarship["description"],
                link=scholarship["link"],
                match_score=round(score, 4),
                match_percentage=round(score * 100),
                reasons=reasons,
            )
        )

    ranked.sort(key=lambda item: item.match_score, reverse=True)
    return ranked[:5]
