import json
from typing import Any, List, Dict
import httpx
from pydantic import BaseModel, ValidationError

from app.core.config import settings


class AlternativeCandidate(BaseModel):
    user_id: int
    name: str
    fit_score: float
    reason: str


class MatchedSkill(BaseModel):
    skill: str
    proficiency: float


class AutoAssignmentResponse(BaseModel):
    assigned_user_ids: List[int] | None = None
    assigned_user_id: int | None = None
    reason: str
    matched_skills: List[MatchedSkill] | None = None
    workload_score: float | None = None
    alternatives: List[AlternativeCandidate] | None = None


def fallback_auto_assign(task_data: dict, available_users: list[dict]) -> dict:
    if not available_users:
        return {
            "assigned_user_ids": [],
            "assigned_user_id": None,
            "reason": "No users available for assignment.",
            "matched_skills": [],
            "workload_score": 0.0,
            "alternatives": [],
        }

    # Extract required skills
    req_skills_raw = task_data.get("required_skills") or ""
    if isinstance(req_skills_raw, list):
        req_skills = [s.strip().lower() for s in req_skills_raw if s and s.strip()]
    else:
        req_skills = [s.strip().lower() for s in req_skills_raw.split(",") if s.strip()]

    # Score each candidate deterministically
    candidates = []
    for u in available_users:
        u_skills = u.get("skills", [])
        matched = []
        user_skills_map = {}
        for s in u_skills:
            s_name = s.get("name", "").strip().lower()
            s_prof = float(s.get("proficiency", 50))
            user_skills_map[s_name] = s_prof

        if req_skills:
            for req in req_skills:
                if req in user_skills_map:
                    matched.append({"skill": req, "proficiency": user_skills_map[req]})
            skill_overlap_ratio = len(matched) / len(req_skills)
            avg_prof = sum(m["proficiency"] for m in matched) / len(matched) if matched else 0.0
            fit_score = skill_overlap_ratio * 70.0 + (avg_prof / 100.0) * 30.0
        else:
            fit_score = 50.0

        candidates.append({
            "user": u,
            "fit_score": round(fit_score, 1),
            "matched": matched,
        })

    # Sort candidates by fit_score descending
    candidates.sort(key=lambda c: c["fit_score"], reverse=True)

    top_cand = candidates[0]
    top_u = top_cand["user"]
    top_matched = top_cand["matched"]
    top_score = top_cand["fit_score"]

    # Compute alternatives from remaining candidates
    alt_list = []
    for alt in candidates[1:3]:
        alt_u = alt["user"]
        alt_list.append({
            "user_id": alt_u["id"],
            "name": alt_u["name"],
            "fit_score": alt["fit_score"],
            "reason": f"Skill match fit score {alt['fit_score']:.1f}% ({len(alt['matched'])}/{len(req_skills) if req_skills else 1} skills)",
        })

    reason = (
        f"Deterministic skill fit match: Selected {top_u['name']} with {top_score:.1f}% match "
        f"({len(top_matched)}/{len(req_skills) if req_skills else 1} matching required skills)."
    )

    return {
        "assigned_user_ids": [top_u["id"]],
        "assigned_user_id": top_u["id"],
        "reason": reason,
        "matched_skills": top_matched,
        "workload_score": 0.8,
        "alternatives": alt_list,
    }


async def generate_auto_assignment(
    task_data: dict, 
    available_users: list[dict], 
    api_key: str | None = None,
    ai_provider: str = "gemini",
    ai_model: str = "gemini-2.5-flash"
) -> dict:
    """
    Takes a task definition and a list of available users (with their skills/proficiencies)
    and asks the AI to select the best fit. Supports both Gemini and Local Ollama via Master Control.
    """
    import os
    
    ollama_host = os.getenv("OLLAMA_HOST", "http://localhost:11434")
    
    active_key = api_key or settings.GEMINI_API_KEY
    if not active_key and ai_provider == "gemini":
        return fallback_auto_assign(task_data, available_users)
        
    prompt = f"""
    You are an AI Workforce Manager. Your job is to assign a specific task to the best employee based on their skills and explain the reasoning.
    
    Task Information:
    Title: {task_data.get('title')}
    Description: {task_data.get('description', 'N/A')}
    Required Skills: {task_data.get('required_skills', 'N/A')}
    
    Available Employees:
    """
    
    for u in available_users:
        skills_str = ", ".join([f"{s['name']} (Level {s['proficiency']})" for s in u.get('skills', [])])
        prompt += f"- ID: {u['id']}, Name: {u['name']}, Skills: {skills_str}\n"
        
    prompt += """
    Based on the above, select the best employee ID(s) for the task and provide explainable alternatives.
    Return ONLY a valid JSON response in the following exact format:
    {
      "assigned_user_ids": [123],
      "assigned_user_id": 123,
      "reason": "Clear explanation of why this candidate is the best fit.",
      "matched_skills": [{"skill": "Python", "proficiency": 80.0}],
      "workload_score": 0.85,
      "alternatives": [
        {"user_id": 124, "name": "Jane Doe", "fit_score": 75.0, "reason": "Alternative fit reasoning"}
      ]
    }
    """
    
    try:
        async with httpx.AsyncClient() as client:
            if ai_provider == "ollama":
                # -----------------------
                # OLLAMA LOCAL AI ROUTING
                # -----------------------
                url = f"{ollama_host.rstrip('/')}/api/generate"
                payload = {
                    "model": ai_model,
                    "prompt": prompt,
                    "stream": False,
                    "format": "json"
                }
                response = await client.post(url, json=payload, timeout=30.0)
                response.raise_for_status()
                data = response.json()
                text = data.get("response", "{}")
            else:
                # -----------------------
                # GEMINI CLOUD AI ROUTING
                # -----------------------
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{ai_model}:generateContent"
                headers = {
                    "Content-Type": "application/json",
                    "x-goog-api-key": active_key
                }
                payload = {
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {"temperature": 0.2}
                }
                response = await client.post(url, headers=headers, json=payload, timeout=15.0)
                response.raise_for_status()
                data = response.json()
                text = data["candidates"][0]["content"]["parts"][0]["text"]
            
            # Clean markdown formatting if present
            if text.startswith("```json"):
                text = text.strip("```json").strip("```").strip()
            elif text.startswith("```"):
                text = text.strip("```").strip()
                
            # Strict validation using Pydantic
            validated = AutoAssignmentResponse.model_validate_json(text)
            return validated.model_dump()

    except Exception as e:
        import logging
        logger = logging.getLogger("goalforge")
        logger.warning("Error calling AI for auto assignment (%s): %s", ai_provider, e)
        # Try fallback provider if Ollama fails
        if ai_provider == "ollama" and active_key:
            logger.info("Falling back to Gemini for auto assignment...")
            return await generate_auto_assignment(task_data, available_users, api_key=active_key, ai_provider="gemini", ai_model="gemini-2.5-flash")
        return fallback_auto_assign(task_data, available_users)
