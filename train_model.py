from sklearn.linear_model import LogisticRegression
import numpy as np

# Features: [gaming_minutes, session_count, avg_session_time]
X = [
    [30, 2, 15],
    [60, 5, 12],
    [120, 10, 20],
    [200, 15, 30],
    [15, 1, 15],
    [90, 8, 11],
    [180, 12, 25],
    [5, 1, 5]
]
# Labels: 0 = Low, 1 = Medium, 2 = High aggression
y = [0, 1, 2, 2, 0, 1, 2, 0]

model = LogisticRegression(multi_class='multinomial', solver='lbfgs', max_iter=500)
model.fit(X, y)

print("⚙️ Coefficients:", model.coef_)
print("📈 Intercept:", model.intercept_)
