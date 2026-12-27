# City Notes Fan Cafe

A hands-on DevOps/GitOps personal project built with **FastAPI**, **React + Leaflet (CARTO Voyager English tiles)**, **PostgreSQL**, **Docker**, **Helm**, **ArgoCD**, and **GitHub Actions**.

## Features
- Public interactive world map, city search, and note browsing on the homepage
- User registration & login (PBKDF2 password hashing + HMAC-signed Bearer tokens)
- Authenticated users can click anywhere on the map to pin a city note (max 300 characters)
- Persistent PostgreSQL storage via Kubernetes `StatefulSet` + `PersistentVolumeClaim`

## Local Development (Docker Compose)
```bash
docker compose up --build
```
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000/docs

## Kubernetes + ArgoCD (Local Free Setup with kind)
Run the idempotent startup script to create the `kind` cluster, install ArgoCD, generate out-of-band Kubernetes secrets (`city-notes-secrets` and `ghcr-secret`), and deploy via ArgoCD:

```bash
./scripts/start-local.sh
```

Then port-forward the services you want to access:
```bash
kubectl port-forward svc/argocd-server -n argocd 8080:443
kubectl port-forward -n city-notes svc/city-notes-cafe-frontend 3000:80
kubectl port-forward -n city-notes svc/city-notes-cafe-backend 8000:8000
```

## Flow Diagram
```mermaid
flowchart TD

subgraph group_frontend["React Map Frontend"]
  node_frontend_entry["React Entry<br/>[main.jsx]"]
  node_frontend_app["City Notes App<br/>[App.jsx]"]
  node_location_picker["Map Location Picker<br/>[App.jsx]"]
end

subgraph group_backend["FastAPI Notes Backend"]
  node_backend_api["Notes API<br/>[main.py]"]
  node_auth["Register / Login & Bearer Auth<br/>[main.py]"]
  node_notes_database[("PostgreSQL StatefulSet + PVC<br/>[postgres-statefulset.yaml]")]
end

subgraph group_deployment["Deployment & GitOps"]
  node_ci["GitHub Actions CI/CD<br/>[ci-cd.yml]"]
  node_helm_chart["Helm Chart<br/>[helm/city-notes]"]
  node_argocd_app["ArgoCD Application<br/>[application.yaml]"]
end

node_user(("Visitor / Signed-in User"))
node_carto_tiles["CARTO Voyager English Tiles"]

node_user -->|"browses / signs in / posts notes"| node_frontend_app
node_frontend_entry -->|"renders"| node_frontend_app
node_frontend_app -->|"renders"| node_location_picker
node_location_picker -->|"reports click"| node_frontend_app
node_frontend_app -->|"API calls"| node_backend_api
node_frontend_app -->|"loads tiles"| node_carto_tiles
node_backend_api -->|"verifies token"| node_auth
node_backend_api -->|"reads & writes"| node_notes_database
node_ci -.->|"pushes multi-arch images & bumps tag"| node_helm_chart
node_argocd_app -.->|"syncs"| node_helm_chart
node_helm_chart -.->|"deploys"| node_frontend_entry
node_helm_chart -.->|"deploys"| node_backend_api
node_helm_chart -.->|"deploys"| node_notes_database
```
