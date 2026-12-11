# GitOps on EKS

A small service delivered the GitOps way: Terraform builds the cluster, GitHub Actions builds and scans the image, ArgoCD deploys whatever is in Git, and Prometheus and Grafana watch it.

```mermaid
flowchart LR
  Dev[git push] --> CI[GitHub Actions: test, build, Trivy scan]
  CI --> REG[(GHCR image)]
  CI -->|commits new image tag| GIT[(k8s manifests in Git)]
  ARGO[ArgoCD] -->|watches| GIT
  ARGO -->|syncs| K8S[Kubernetes / EKS]
  REG --> K8S
  PROM[Prometheus + Grafana] -->|scrapes /metrics| K8S
```

## Why GitOps

- CI has **no access to the cluster**. It only pushes an image and commits a tag.
- Git is the source of truth. Manual changes in the cluster are reverted (`selfHeal`).
- Rollback is a `git revert`.

## Layout

| Path | Contents |
|---|---|
| `app/` | Node.js service with `/health` and `/metrics`, tests, Dockerfile |
| `.github/workflows/ci.yml` | Test, build, scan, push, update tag |
| `k8s/` | Kustomize base and `dev` overlay |
| `argocd/` | ArgoCD Applications (app and monitoring stack) |
| `monitoring/` | ServiceMonitor for the app |
| `terraform/` | VPC and EKS cluster |

## One-time setup

After the first successful CI run, make the image public so the cluster can pull it: GitHub profile → Packages → `gitops-eks-platform` → Package settings → Change visibility → Public.

## Option A: run locally (free)

In Docker Desktop, enable Kubernetes (Settings → Kubernetes). Then:

```bash
kubectl config use-context docker-desktop
```

Continue with [Install ArgoCD](#install-argocd).

## Option B: run on AWS EKS (costs money)

The EKS control plane, two `t3.medium` nodes and a NAT gateway are all billed by the hour. Destroy the cluster when you are done.

```bash
cd terraform
terraform init
terraform apply
aws eks update-kubeconfig --region ap-south-1 --name gitops-eks
cd ..
```

## Install ArgoCD

```bash
kubectl create namespace argocd
kubectl apply -n argocd --server-side -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
kubectl wait -n argocd --for=condition=available deploy/argocd-server --timeout=300s

kubectl apply -f argocd/app.yaml
kubectl apply -f argocd/monitoring.yaml          # EKS
# kubectl apply -f argocd/monitoring-local.yaml  # Docker Desktop instead (node-exporter cannot run there)
```

ArgoCD UI at https://localhost:8443 (user `admin`):

```bash
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d
kubectl -n argocd port-forward svc/argocd-server 8443:443
```

## See the app and metrics

```bash
kubectl -n dev port-forward svc/gitops-demo 8080:80      # http://localhost:8080

# once the monitoring app is Healthy
kubectl apply -f monitoring/servicemonitor.yaml
kubectl -n monitoring port-forward svc/monitoring-grafana 3000:80
```

In Grafana → Explore, query `rate(http_requests_total[5m])`. The login is in the `monitoring-grafana` secret.

## Try the GitOps loop

1. Change the response in `app/server.js` and push to `main`.
2. CI builds the image and commits the new tag.
3. ArgoCD picks it up (within about 3 minutes) and rolls it out.

## Clean up (EKS)

```bash
kubectl delete -f argocd/
cd terraform && terraform destroy
```
