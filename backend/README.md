# Optional Python backend (run locally)

The web app itself is fully self-contained: gesture, emotion, sign language and
virtual mouse all run on-device in the browser with MediaPipe Tasks Vision.
This folder is the optional **local** Python counterpart for people who want
OS-level control (moving the real system cursor) or server-side batch analysis.
It is not deployed with the web app — the hosting runtime is TypeScript/edge only.

## Run

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r ../requirements.txt
python app.py            # http://127.0.0.1:8000
```

## Endpoints

| Method | Path              | Body                        | Returns                     |
| ------ | ----------------- | --------------------------- | --------------------------- |
| GET    | `/health`         | —                           | `{status, modules}`         |
| POST   | `/gesture`        | `{landmarks: [[x,y,z],...]}`| `{gesture, confidence}`     |
| POST   | `/emotion`        | `{blendshapes: {name:score}}`| `{emotion, scores}`        |
| POST   | `/sign`           | `{landmarks: [...]}`        | `{letter, confidence}`      |
| POST   | `/mouse`          | `{landmarks: [...], move}`  | `{x, y, click}`             |

Point the frontend at it by sending the landmark arrays from `src/lib/vision.ts`
to these routes instead of classifying in the browser.
