# Gaming Behavior Tracker

A Chrome extension (Manifest V3) that tracks time spent on gaming websites and classifies the day's play pattern as **Low**, **Medium** or **High** aggression, using a Logistic Regression model that runs entirely in the browser.

## Features
- Tracks time on `steampowered.com` and `roblox.com`
- Shows today's play time, session count and predicted level, updating live
- Downloads a text report, or shares it through WhatsApp or Gmail
- Manual reset
- Shows Low, Medium and High model probabilities
- Saves user-labelled daily samples and exports them as CSV
- Classifies locally, with no backend server

## How It Works

| Stage | File | Description |
|---|---|---|
| Tracking | `background.js` | Records sessions in `chrome.storage.local` |
| Training | `train_model.py` | Trains the model and exports its weights |
| Weights | `model_weights.js` | 3×3 coefficient matrix and 3 intercepts |
| Inference | `classifier.js` | Softmax over the class scores |
| Interface | `popup.html`, `popup.js` | Displays results and reports |

## Model
Multinomial Logistic Regression (scikit-learn) with three features:

1. **Duration:** total minutes played today
2. **Frequency:** number of sessions
3. **Average session:** duration ÷ frequency

For each class, `z = w · x + b`. Softmax converts the three scores into probabilities, and the most probable class is shown.

## Data and Evaluation
`dataset.csv` holds 8 manually labelled samples. `train_model.py` reports training accuracy and Leave-One-Out cross-validation accuracy. To add real data, save one labelled sample a day in the popup, put the exported `collected_samples.csv` in the project folder and retrain.

## Installation
1. Clone or download this repository.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the project folder.
4. Visit a supported site and open the extension popup.

## Retraining (optional)
```bash
pip install scikit-learn
python train_model.py
```
This regenerates `model_weights.js`. Reload the extension afterwards.

## Limitations
- The model is a proof of concept, trained on 8 hand-labelled samples; it has not been validated on real users.
- "Aggression" is estimated from play-time patterns only, not from in-game behaviour or chat, and is not a psychological assessment.
- Only the two listed websites are tracked, not desktop games.

## Future Work
- Grow the labelled dataset across several users and evaluate on held-out data
- Allow users to add their own gaming sites
- Add weekly trends
