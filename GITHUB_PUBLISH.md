# Publish VoiceTrip to a public GitHub repository

The hackathon requires a **public** GitHub repository. From this project folder:

## Option A — GitHub CLI (creates the public repository and pushes in one command)

```bash
gh auth login
gh repo create voicetrip --public --source=. --remote=origin --push
```

If `gh` is not installed, install GitHub CLI first or use Option B.

## Option B — Create the repository in the browser

1. Open https://github.com/new while signed in as your GitHub account.
2. Repository name: `voicetrip`.
3. Set visibility to **Public**.
4. Leave “Add a README”, `.gitignore`, and license unchecked so the repository starts empty.
5. Create the repository, then run the following from this project folder (replace `YOUR_GITHUB_USERNAME`):

```bash
git init
git add .
git commit -m "Build VoiceTrip Round 2 prototype"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/voicetrip.git
git push -u origin main
```

If Git asks you to authenticate, use the browser-based Git Credential Manager flow or GitHub CLI (`gh auth login`). Do not paste access tokens into source files or chat.

## Before submission

- Open the repository in a private/incognito browser window to confirm it is public.
- Confirm `Dockerfile`, `docker-compose.yml`, `.env.example`, and `README.md` are present at the repository root.
- Check that no `.env`, `.env.local`, API key, or personal credential was committed.
- Follow the README Docker instructions: `docker compose up --build`, then open port `3000`.
