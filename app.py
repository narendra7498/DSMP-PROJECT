from flask import Flask, render_template, request, jsonify
import pandas as pd
import google.generativeai as genai
import json
import re
import os

app = Flask(__name__)

# =====================================================
# GEMINI API SETUP
# =====================================================
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "AIzaSyA-atuupOL9W4eqJZU7hDcUhezMiFSdOLg")

genai.configure(api_key=GEMINI_API_KEY)
model = genai.GenerativeModel("gemini-1.5-flash")

# =====================================================
# CITY TO STATE MAP
# =====================================================
CITY_TO_STATE = {
    "mumbai": "maharashtra",
    "pune": "maharashtra",
    "kolhapur": "maharashtra",
    "nagpur": "maharashtra",

    "bangalore": "karnataka",
    "bengaluru": "karnataka",
    "mysore": "karnataka",

    "delhi": "delhi",
    "new delhi": "delhi",

    "hyderabad": "telangana",
    "chennai": "tamil nadu",
    "kolkata": "west bengal",
    "ahmedabad": "gujarat",

    "jaipur": "rajasthan",
    "lucknow": "uttar pradesh",
    "patna": "bihar",

    "kochi": "kerala",
    "goa": "goa",

    "Indore": "madhya pradesh",

    "remote": "remote",
    "pan india": "pan india"
}

# =====================================================
# LOAD CSV
# =====================================================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CSV_PATH = os.path.join(BASE_DIR, "data", "internship.csv")

try:
    internships_df = pd.read_csv(CSV_PATH)

    internships_df["location"] = internships_df["location"].astype(str).str.strip()

    internships_df["stipend"] = (
        internships_df["stipend"]
        .astype(str)
        .str.replace("₹", "", regex=False)
        .str.replace("/month", "", regex=False)
        .str.strip()
    )

    internships_df["stipend"] = pd.to_numeric(
        internships_df["stipend"], errors="coerce"
    ).fillna(0).astype(int)

    def get_state(city):
        return CITY_TO_STATE.get(str(city).lower().strip(), "")

    internships_df["state"] = internships_df["location"].apply(get_state)

    internships_df.fillna("", inplace=True)

    all_skills = set()

    for row in internships_df["required_skills"]:
        skills = str(row).lower().split(",")

        for skill in skills:
            skill = skill.strip()
            if skill:
                all_skills.add(skill)

    print("CSV Loaded Successfully")

except Exception as e:
    print("CSV Error:", e)
    exit()

# =====================================================
# EDUCATION LEVELS
# =====================================================
EDUCATION_LEVELS = {
    "10th pass": 0,
    "12th pass": 1,
    "diploma": 2,
    "bca": 3,
    "bsc": 3,
    "bcom": 3,
    "ba": 3,
    "btech": 3,
    "mca": 4,
    "mba": 4,
    "mtech": 4
}

# =====================================================
# GEMINI APPLY LINK
# =====================================================
def get_apply_link(company, title, location):

    prompt = f"""
Find official internship apply link.

Company: {company}
Role: {title}
Location: {location}

Return JSON only:
{{"apply_url":"https://...", "source":"LinkedIn"}}
"""

    try:
        response = model.generate_content(prompt)

        text = response.text.strip()
        text = re.sub(r"```json|```", "", text).strip()

        data = json.loads(text)

        url = data.get("apply_url", "")
        source = data.get("source", "Web")

        if url.startswith("http"):
            return url, source

    except:
        pass

    query = f"{company} {title}".replace(" ", "%20")

    return f"https://www.linkedin.com/jobs/search/?keywords={query}", "LinkedIn"

# =====================================================
# HOME PAGE
# =====================================================
@app.route("/")
def home():
    return render_template(
        "index.html",
        all_skills=sorted(list(all_skills))
    )

# =====================================================
# RECOMMENDATION ROUTE
# =====================================================
@app.route("/recommend", methods=["POST"])
def recommend():

    data = request.get_json()

    qualification = data.get("qualification", "").lower().strip()
    skills_input = data.get("skills", "").lower().strip()
    sector = data.get("sector_interested", "").lower().strip()
    location = data.get("location_interested", "").lower().strip()

    user_skills = [x.strip() for x in skills_input.split(",") if x.strip()]

    matched_skills = set()

    for us in user_skills:
        for db in all_skills:
            if us in db or db in us:
                matched_skills.add(db)

    user_level = EDUCATION_LEVELS.get(qualification, -1)

    results = []

    for _, row in internships_df.iterrows():

        internship_state = row["state"].lower().strip()

        if location:
            if internship_state != location:
                if internship_state not in ["remote", "pan india"]:
                    continue

        required_skills = set(
            x.strip().lower()
            for x in row["required_skills"].split(",")
            if x.strip()
        )

        if user_skills:
            if not matched_skills.intersection(required_skills):
                continue

        req_level = 0
        req_edu = row["required_education"].lower()

        for key, val in EDUCATION_LEVELS.items():
            if key in req_edu:
                req_level = max(req_level, val)

        if user_level != -1 and user_level < req_level:
            continue

        score = 0

        if location and internship_state == location:
            score += 20

        if sector and sector in row["sector"].lower():
            score += 10

        match_count = len(
            matched_skills.intersection(required_skills)
        )

        score += match_count * 15

        if score > 0:
            rec = row.to_dict()
            rec["score"] = score
            results.append(rec)

    results = sorted(
        results,
        key=lambda x: x["score"],
        reverse=True
    )[:3]

    for rec in results:
        url, source = get_apply_link(
            rec["company_name"],
            rec["title"],
            rec["location"]
        )

        rec["apply_url"] = url
        rec["apply_source"] = source

    return jsonify(results)

# =====================================================
# RUN APP
# =====================================================
if __name__ == "__main__":
    app.run(debug=True)