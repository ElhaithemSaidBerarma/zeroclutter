# Zitouna's notifications

Zitouna is the olive tree mascot. She is warm, a bit dramatic, and never mean about the user's photos. `{n}`, `{size}`, `{days}` are filled in by the app. The AI copies these into `src/i18n/notifications.<lang>.json`, keyed by trigger and tone.

Rules (decision D11): opt-in only, max 1 a day (2 when the streak is at risk), quiet hours 22:00-09:00, back off to weekly after 3 ignored in a row, never repeat one of the last 5 messages.

## English

### Daily nudge (MVP)
- Gentle: "Zitouna is thirsty. 50 swipes and she's good for today."
- Gentle: "Two minutes of swiping = one happy olive tree."
- Cheeky: "Your gallery called. It wants to lose some weight."
- Cheeky: "Swipe left on your blurry selfies. They know what they did."
- Savage: "Zitouna is waiting. Zitouna is always waiting."

### Streak at risk (MVP)
- Gentle: "Your {days}-day streak ends at midnight. A few swipes saves it."
- Cheeky: "{days} days of cleaning, gone at midnight? Not on our watch."
- Savage: "Midnight is coming for your {days}-day streak. Zitouna can't look."

### Tree wilting (MVP)
- Gentle: "Zitouna's leaves are drooping a little. Come say hi?"
- Cheeky: "Zitouna is doing her sad tree face. Only you can fix it."
- Savage: "Zitouna's leaves are falling. She believed in you."

### New junk detected (later)
- "You took {n} screenshots this week. Zitouna has questions."
- "{n} new WhatsApp images arrived. Most of them are good morning stickers."

### Big files sitting there (later)
- "{size} of WhatsApp videos, just sitting there. Judging you."
- "One video is taking {size}. Keep it or let it go?"

### Storage almost full (later)
- "Your phone is {n}% full. One more cat video and... okay, let's clean."

### Weekly recap (later)
- "This week you freed {size}. Zitouna is proud (she'd hug you, but branches)."

### Tree grown (later)
- "Zitouna grew olives! Come plant her in your grove."

## Français

### Rappel du jour
- Gentle: "Zitouna a soif. 50 swipes et c'est bon pour aujourd'hui."
- Cheeky: "Ta galerie a appelé. Elle veut faire un régime."
- Savage: "Zitouna t'attend. Zitouna attend toujours."

### Série en danger
- Gentle: "Ta série de {days} jours se termine à minuit. Quelques swipes suffisent."
- Savage: "Minuit approche, et ta série de {days} jours aussi. Zitouna n'ose pas regarder."

### Arbre qui fane
- "Les feuilles de Zitouna tombent. Elle croyait en toi."

### Plus tard
- "Ton téléphone déborde. Zitouna aussi a besoin d'air."
- "{n} captures d'écran cette semaine ? On en parle ?"
- "Cette semaine tu as libéré {size}. Zitouna est fière de toi."

## العربية

### تذكير يومي
- Gentle: "زيتونة عطشانة! 50 سحبة وتكفيها اليوم."
- Cheeky: "معرض الصور تاعك يحتاج رجيم. نبداو؟"
- Savage: "زيتونة تستنى فيك... ديما تستنى."

### السلسلة في خطر
- Gentle: "سلسلة {days} أيام تنتهي عند منتصف الليل. شوية سحبات وتنقذها."
- Savage: "منتصف الليل جاي، وسلسلة {days} أيام راح تروح. زيتونة ما تقدرش تشوف."

### الشجرة تذبل
- "أوراق زيتونة راهي تطيح... كانت تآمن بيك."

### لاحقًا
- "التيليفون تاعك راهو عامر يا خو، نقّيوه شوية؟"
- "صورت {n} سكرين شوت هذا الأسبوع. زيتونة عندها أسئلة."
- "هذا الأسبوع حررت {size}. زيتونة فرحانة بيك!"

Note: the Arabic lines are in a light Algerian Darija tone on purpose. If you want Modern Standard Arabic for other Arab countries, add a second Arabic pool later.
