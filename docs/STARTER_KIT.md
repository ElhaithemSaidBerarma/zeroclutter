# SwipeClean starter kit

This folder is the starting point of the app. It holds no app code yet: it holds the instructions, plan and tasks that your AI coder (Claude Code, DeepSeek...) reads, so it builds the app the way the plan says.

## What's inside

| Path | What it is |
| --- | --- |
| `CLAUDE.md` | Rules the AI follows every time (stack, design porting, delete safety, privacy) |
| `AGENTS.md` | Same rules, pointer for other AI tools |
| `docs/PLAN.md` | The full development plan |
| `docs/DECISIONS.md` | Locked choices. Edit this file if you change your mind about something |
| `docs/PROGRESS.md` | Task checklist. The AI ticks tasks here |
| `docs/tasks/` | One file per phase, each task with a "Done when" list |
| `docs/NOTIFICATIONS_COPY.md` | All of Zitouna's notification messages, EN / FR / AR |
| `design/` | Put your two Stitch themes here (see `design/README.md`) |
| `prompts/` | Ready prompts to paste into your AI coder |
| `.claude/commands/` | Shortcuts for Claude Code: `/next-task`, `/port-screen`, `/check-task` |

## Steps

1. **Unzip** this folder where you keep your projects. Rename it if you want (e.g. `nadif-app`).
2. **Add your designs:**
   - Original theme → `design/theme-1-original/`
   - Electric Myth theme → `design/theme-2-electric-myth/`
   - Put each screen's HTML there, named like the list in `design/README.md` (home.html, swipe-photo.html...). Add `DESIGN.md` if Stitch gave you one. Put images in `design/assets/`.
3. **Check `docs/DECISIONS.md`**, especially which theme is the main one (default: Electric Myth).
4. **Install on your computer** (once): Node.js LTS, Git, Android Studio (for the emulator) or a real Android phone with USB debugging, and `npm install -g eas-cli`.
5. **Open the folder** in your IDE and start Claude Code (or your AI coder) inside it.
6. **Paste `prompts/START.md`** as the first message. The AI will scaffold the Expo app here and do task 0.1.
7. After that, for each task, type `/next-task` in Claude Code (or paste `prompts/NEXT_TASK.md` in other tools). Test on your phone, then go on.
8. Use Git: commit after every finished task (`git add -A && git commit -m "task 1.3 done"`), so you can go back if the AI breaks something.

## Accounts you will need (not now, when the tasks ask)

- Expo account (free): for cloud builds. Task 0.1.
- Google Play developer account ($25): before the closed test. Task 1.6.
- RevenueCat and AdMob (free): task 4.1.
- Apple Developer ($99/year): only for the iPhone launch. Task 5.2.
