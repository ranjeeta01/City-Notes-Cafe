# City Notes Fan Cafe

A hands-on DevOps/GitOps personal project built with **FastAPI**, **React + Leaflet (OpenStreetMap)**, **Docker**, **Helm**, **ArgoCD**, and **GitHub Actions**.

## Features
- Sign in with a username (`X-User` header)
- Click anywhere on the map to drop a pin and post a city note (max 300 characters)
- Search notes by city name

## Local Development
```bash
docker compose up --build
```
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000/docs

## Kubernetes + ArgoCD (Local Free Setup with kind/k3d)
1. Update `YOUR_GITHUB_USERNAME` in `helm/city-notes/values.yaml` and `argocd/application.yaml`.
2. Install ArgoCD in your local `kind` or `k3d` cluster.
3. Apply the ArgoCD Application:
   ```bash
   kubectl apply -f argocd/application.yaml
   ```
