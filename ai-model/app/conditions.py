from typing import Any


SUPPORTED_CONDITIONS: dict[str, dict[str, Any]] = {
    "Acral_Lentiginous_Melanoma": {
        "display_name": "Acral Lentiginous Melanoma",
        "description": (
            "A dark change under or around the nail that may indicate a serious pigment-related problem."
        ),
        "general_advice": (
            "Avoid injuring the nail, keep track of changes in color or size, and seek medical evaluation promptly."
        ),
        "doctor_recommendation": (
            "Because this result may be urgent, a dermatologist should be consulted as soon as possible."
        ),
        "urgent": True,
    },
    "blue_finger": {
        "display_name": "Blue Finger",
        "description": (
            "A bluish appearance that could be related to reduced blood flow or lower oxygen reaching the finger."
        ),
        "general_advice": (
            "Keep the hand warm, avoid smoking if relevant, and watch for pain, numbness, or breathing symptoms."
        ),
        "doctor_recommendation": (
            "Prompt medical review is recommended, especially if the color change is new or persistent."
        ),
        "urgent": True,
    },
    "clubbing": {
        "display_name": "Clubbing",
        "description": (
            "A change in nail and fingertip shape that could be related to an underlying lung, heart, or other body condition."
        ),
        "general_advice": (
            "Notice if there are symptoms like cough, shortness of breath, or fatigue, and arrange medical evaluation."
        ),
        "doctor_recommendation": (
            "A doctor visit is recommended because this finding can be linked to conditions that need assessment."
        ),
        "urgent": False,
    },
    "Healthy_Nail": {
        "display_name": "Healthy Nail",
        "description": (
            "The nail appears within a healthy pattern without a clear sign of the supported abnormalities."
        ),
        "general_advice": (
            "Keep nails clean and trimmed, protect them from trauma, and monitor for any new change."
        ),
        "doctor_recommendation": (
            "No urgent action is suggested from this result alone, but a clinician can still help if symptoms appear."
        ),
        "urgent": False,
    },
    "Onychogryphosis": {
        "display_name": "Onychogryphosis",
        "description": (
            "A very thick, curved nail change that may be related to repeated pressure, trauma, or long-term nail changes."
        ),
        "general_advice": (
            "Avoid aggressive trimming and consider professional nail care, especially if the nail is thick or painful."
        ),
        "doctor_recommendation": (
            "A podiatrist or dermatologist may help if the nail is painful, difficult to trim, or worsening."
        ),
        "urgent": False,
    },
    "pitting": {
        "display_name": "Nail Pitting",
        "description": (
            "Small dents on the nail surface that could be related to skin conditions such as psoriasis or eczema."
        ),
        "general_advice": (
            "Keep the nails moisturized, avoid trauma, and notice any rash, scalp changes, or joint pain."
        ),
        "doctor_recommendation": (
            "A dermatologist may help if the pitting is spreading, worsening, or linked to skin symptoms."
        ),
        "urgent": False,
    },
}


def get_condition_details(condition_name: str) -> dict[str, Any] | None:
    if condition_name not in SUPPORTED_CONDITIONS:
        return None

    condition = SUPPORTED_CONDITIONS[condition_name]
    return {
        "name": condition_name,
        "displayName": condition["display_name"],
        "description": condition["description"],
        "generalAdvice": condition["general_advice"],
        "doctorRecommendation": condition["doctor_recommendation"],
        "urgent": condition["urgent"],
    }
