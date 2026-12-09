"""
Helpers for the user profile the frontend sends with every request.

The server keeps no per-user state: the profile (and an uploaded health
report) come with each request, so two people using the live demo at the
same time never see each other's data.
"""

from typing import Dict, List, Optional

DEFAULT_GOAL = "healthy eating"


def clean_profile(profile: Optional[Dict]) -> Dict:
    """Return a profile with safe defaults for every field we use"""
    profile = profile if isinstance(profile, dict) else {}
    allergies = profile.get("allergies") or []
    if isinstance(allergies, str):
        allergies = [a.strip() for a in allergies.split(",")]
    allergies = [str(a).strip() for a in allergies if str(a).strip()]
    return {
        "name": str(profile.get("name") or "User"),
        "goal": str(profile.get("goal") or DEFAULT_GOAL),
        "gender": str(profile.get("gender") or "").strip(),
        "height": str(profile.get("height") or "").strip(),
        "weight": str(profile.get("weight") or "").strip(),
        "allergies": allergies,
    }


def describe_profile(profile: Optional[Dict]) -> str:
    """One short block of text describing the user, for LLM prompts"""
    p = clean_profile(profile)
    lines: List[str] = [f"Goal: {p['goal']}"]
    lines.append("Allergies / dietary needs: " + (", ".join(p["allergies"]) if p["allergies"] else "none given"))
    if p["gender"] and p["gender"].lower() != "not specified":
        lines.append(f"Gender: {p['gender']}")
    if p["height"]:
        lines.append(f"Height: {p['height']}")
    if p["weight"]:
        lines.append(f"Weight: {p['weight']}")
    return "\n".join(lines)
