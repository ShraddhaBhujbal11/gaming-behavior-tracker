// Softmax inference for the exported logistic regression model
function softmax(z) {
  const max = Math.max(...z);
  const exps = z.map(v => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map(e => e / sum);
}

function classify(model, durationMin, sessions) {
  const features = [durationMin, sessions, sessions > 0 ? durationMin / sessions : 0];
  const z = model.coef.map((row, i) =>
    row.reduce((sum, w, j) => sum + w * features[j], model.intercept[i])
  );
  const probs = softmax(z);
  return { label: model.classes[probs.indexOf(Math.max(...probs))], probs, features };
}

if (typeof module !== 'undefined') module.exports = { softmax, classify };
