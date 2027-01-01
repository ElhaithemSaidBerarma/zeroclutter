# Web preview

Runs the real screens in a browser with a sample photo library, to take screenshots and recordings without a
phone. Only the phone's own parts are replaced (media library, file scanner, toasts); screens, database,
decks, duplicates, garden and Bin are the app's code.

```bash
WEB_PREVIEW=1 npx expo start --web --port 8090
node tools/web-preview/serve.js      # then open http://localhost:8091
python tools/web-preview/capture.py    # screenshots into tools/web-preview/out
```

`photos/` holds generated pictures, not anyone's real photos. Nothing here is part of the app builds.
