# Sensitive permission declarations (task 4.6)

Play reviews two of ZeroClutter's permissions by hand. Fill these forms in Play Console → App content
→ Sensitive app permissions. Short, factual answers pass more often.

## 1. All files access (MANAGE_EXTERNAL_STORAGE)

**Core feature category:** File management

**Why the app needs it (paste):**
> ZeroClutter is a storage cleaner. Its core feature is letting the user review the files that fill their
> storage (downloads, documents, WhatsApp and Telegram files, APKs, archives) one by one and delete the
> ones they no longer need, and showing a map of what takes space in every folder of shared storage. This
> needs to list and delete files in any folder the user chooses, which the Storage Access Framework and
> MediaStore cannot do for non-media files across all folders. Access is optional: the app asks only when
> the user opens the Files deck or the storage map, explains why first, and works for photos and videos
> without it. Nothing is uploaded; the app has no server.

**Video:** see the recording script below (show the request screen and the feature using it).

## 2. Photos and videos (READ_MEDIA_IMAGES / READ_MEDIA_VIDEO)

**Why (paste):**
> Sorting and deleting the user's photos and videos is the app's core purpose: it shows each photo or
> video as a card, the user swipes to keep or delete, and confirms a batch delete. This needs ongoing
> access to the whole library, so the Android photo picker (one-time selection) is not enough.

## Other permissions (no form, just be aware)
- POST_NOTIFICATIONS: asked only after the first clean, with a pre-prompt (opt-in reminders).
- com.google.android.gms.permission.AD_ID: added by AdMob (declare in the Ads section).
- BILLING: added by RevenueCat for purchases.
- RECORD_AUDIO is NOT requested (expo-audio microphone is off).

## Screen recording script (about 60 seconds, record with the phone's screen recorder)

Use a phone with some test files in Download. Record in English. No real personal photos on screen.

1. (0-5 s) Open ZeroClutter on Home. Show the "you freed" ring.
2. (5-15 s) Tap the **Files** deck. The All files access explanation screen appears. Pause 2 s on the text.
3. (15-25 s) Tap the button. Android's "All files access" page opens. Turn it on for ZeroClutter, go back.
4. (25-40 s) The Files deck loads: swipe left on an old APK and a PDF, right on one file.
5. (40-50 s) Open the **Bin**, tap Delete, confirm. The success screen shows the space freed.
6. (50-60 s) Open the **Map** tab: show folder blocks and tap into Download.

Upload the video unlisted on YouTube or Google Drive and paste the link in the declaration.
For the photo permission form, a 20 s clip is enough: open a photo deck, swipe a few cards, delete in the Bin.
