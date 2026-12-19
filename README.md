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

Browser-based inference with Cloudflare Pages as the target hosting platform.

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
