# FurBridge AI

AI-assisted animal welfare fundraising for the PetFinder.my AI Fur Good competition.

## Features

- Browser-based AI adoption risk prediction
- Personalized donation recommendations
- Simulated donations and monthly sponsorships
- Rescuer workspace and campaign approvals
- Impact dashboard and model validation
- Responsive mobile interface

## Model Performance

| Metric | Result |
|---|---:|
| Historical profiles | 14,993 |
| ROC-AUC | 0.7383 |
| Average precision | 0.5209 |
| Brier score | 0.1718 |
| Detection lift | 1.74x |
| ONNX model size | 2.11 MiB |
| Browser validation | 7/7 |
| Workflow tests | 20/20 |

Evaluation uses five-fold cross-validation grouped by rescuer.

## Technology

React, TypeScript, Vite, CatBoost, ONNX Runtime Web, WebAssembly and Vitest.

## Run Locally

Requires Node.js and npm.

    npm ci
    npm run dev

## Testing

    npm test
    npm run build
    npm run preview

## Deployment

Live application: https://furbridge-ai.pages.dev

Deployed on Cloudflare Pages with browser-based AI inference.

Production verification:

- 7/7 browser ML tests passed.
- Observed average inference time: 0.14 ms after model loading.
- Maximum Python/browser prediction difference: 5.76e-8.
- Fresh-input adoption risk prediction verified.
- Simulated donation and campaign approval workflows verified.
- Model inference API cost: $0.

## Research Notebook

https://www.kaggle.com/code/aliimranadil/furbridge-ai-research-and-model-validation

## Limitations

- Campaigns and payments are simulated.
- Campaign history is stored locally.
- Model predictions use historical adoption outcomes.
- Real-world fundraising impact requires further evaluation.
- Animal photographs are illustrative.

## Image Credits

See IMAGE_CREDITS.md.

## Development Disclosure

AI-assisted development was used throughout this project.


## Model Reproducibility

Kaggle notebook Version 3 completed a full execution in 4 minutes 26 seconds.

The reproduced feature schema and test fixtures were byte-identical to the deployed files.

The two ONNX models produced identical predictions across 56 tested profiles, including age variations.

Maximum observed prediction difference: 0.
