# gaming-behavior-tracker
"Chrome extension to monitor gaming behavior and detect aggression"

# Gaming Behavior Tracker Chrome Extension

A Chrome extension that monitors gaming time on specific websites and detects aggression based on user interaction.

## How to Install

1. Download or clone this repository.
2. Go to `chrome://extensions` in your Chrome browser.
3. Enable **Developer Mode** (top right).
4. Click **"Load unpacked"** and select the extension folder.
5. You're ready to go!

## Features
- Tracks gaming time on steampowered.com and roblox.com
- Detects aggression levels (Low, Medium, High)
- Shows today's totals and behavior level in popup
- Allows report sharing and download

## Model
- 3-class multinomial Logistic Regression (scikit-learn): Low, Medium, High
- Features: total duration (min), session frequency, average session length (min)
- `python train_model.py` retrains and exports the 3x3 weights and intercepts to `model_weights.js`
- `classifier.js` runs softmax inference in the browser; the popup updates every second during a session

Limitation: the model is trained on 8 hand-labelled samples, so it is a proof of concept. "Aggression" is inferred from playtime patterns only.
