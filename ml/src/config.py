CONTROLLED_EQUIPMENT = [
    "Dumbbells",
    "Barbell",
    "EZ Bar",
    "Flat Bench",
    "Incline Bench",
    "Cable Machine",
    "Lat Pulldown Machine",
    "Leg Press Machine",
    "Smith Machine",
    "Kettlebell",
    "Resistance Band",
    "Pull-up Bar",
    "Dip Bars",
    "Treadmill",
    "Stationary Bike",
    "Medicine Ball",
    "Stability Ball",
    "Foam Roller",
    "Yoga Mat",
    "No equipment",
]

DEFAULT_GYM_EQUIPMENT = list(CONTROLLED_EQUIPMENT)

# Recovered injury caution window (default 12 weeks per §B4)
RECOVERED_INJURY_CAUTION_WEEKS = 12

# Maximum Jaccard similarity between generated plans for same member per §B2
MAX_SIMILARITY_THRESHOLD = 0.60
MAX_GENERATION_ATTEMPTS = 20

