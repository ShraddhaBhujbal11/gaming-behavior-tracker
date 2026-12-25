"""Generate SYNTHETIC gaming days. These are simulated, not real users.

The labels are heuristic and are generated from duration and session frequency.
This dataset is for pipeline experiments only; it does not validate real-world
aggression or psychological behaviour.
"""
import csv
import random
from pathlib import Path

rng = random.Random(42)
rows = []

for _ in range(500):
    # Skewed playtime: most days are shorter, with a few long days.
    duration = int(min(360, max(5, rng.lognormvariate(4.2, 0.8))))

    # Simulate session patterns; more playtime often allows more sessions.
    typical_session = max(8, rng.gauss(18 + duration * 0.12, 8))
    sessions = max(1, min(15, round(duration / typical_session)))
    average_session = round(duration / sessions, 2)

    # Heuristic label with noise. This is an assumption, not a validated label.
    score = duration + 3 * (sessions - 3) + rng.gauss(0, 18)
    label = "Low" if score < 50 else "Medium" if score < 115 else "High"

    rows.append((duration, sessions, average_session, label))

output = Path(__file__).with_name("synthetic_dataset.csv")
with output.open("w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    writer.writerow(["duration_min", "sessions", "avg_session_min", "label"])
    writer.writerows(rows)

counts = {name: sum(row[3] == name for row in rows)
          for name in ("Low", "Medium", "High")}
print(f"Wrote {len(rows)} synthetic rows to {output.name}: {counts}")
