# Thanuwa marketing kit

Seven ready-to-post videos recorded from the real site, with captions and hashtags for each platform.
They have no sound on purpose: add a trending sound inside TikTok, Instagram or YouTube when you post
(those apps only let you use their licensed music that way), or record your own voice-over.

| File                              | Length | Size      | Where                                                  |
| --------------------------------- | ------ | --------- | ------------------------------------------------------ |
| `videos/thanuwa-intro.mp4`        | 23 s   | 1080×1920 | TikTok, Reels, Shorts, Facebook Reels, WhatsApp Status |
| `videos/how-to-sign-up.mp4`       | 24 s   | 1080×1920 | same                                                   |
| `videos/play-along-songs.mp4`     | 23 s   | 1080×1920 | same                                                   |
| `videos/tune-with-your-phone.mp4` | 18 s   | 1080×1920 | same                                                   |
| `videos/practice-games.mp4`       | 17 s   | 1080×1920 | same                                                   |
| `videos/sinhala-interface.mp4`    | 14 s   | 1080×1920 | same (best for Sinhala audiences)                      |
| `videos/youtube-tutorial.mp4`     | 85 s   | 1920×1080 | YouTube (normal video), Facebook page                  |

## Post captions

Copy, paste, then add your link (bio link on TikTok and Instagram; in the description on YouTube and
Facebook).

**1. Intro** (`thanuwa-intro.mp4`)

> Learn guitar for FREE 🎸 Sinhala & English songs, a step-by-step path, tuner and practice games. Made in Sri Lanka 🇱🇰
> නොමිලේ ගිටාර් ඉගෙන ගන්න! සිංහල සහ ඉංග්‍රීසි ගීත, පියවරෙන් පියවර පාඩම්. 🎶
> #guitar #srilanka #learnguitar #sinhalasongs #guitarlessons #ගිටාර් #thanuwa

**2. Sign up** (`how-to-sign-up.mp4`)

> Make your free Thanuwa account in 20 seconds. No password: just your email and a code. Your lessons and songbook follow you to every phone 📱💻
> #guitar #srilanka #learnguitar #howto #thanuwa

**3. Play along** (`play-along-songs.mp4`)

> Too high to sing? Change the key with one tap, then press play and follow the chords 🎶 Free on Thanuwa.
> ගීතයේ කී එක වෙනස් කරලා එක්ව වාදනය කරන්න!
> #guitarchords #sinhalasongs #playalong #srilanka #thanuwa

**4. Tuner** (`tune-with-your-phone.mp4`)

> Tune your guitar with just your phone. No app to install 📱🎸 Free on Thanuwa.
> ෆෝන් එකෙන්ම ගිටාර් එක ටියුන් කරන්න!
> #guitartuner #guitartips #srilanka #beginnerguitar #thanuwa

**5. Practice games** (`practice-games.mp4`)

> Practice that feels like a game 🎮 Strum trainer (even Baila 6/8!), one-minute chord changes and an ear trainer. 20 minutes a day.
> #baila #guitarpractice #srilanka #learnguitar #thanuwa

**6. Sinhala** (`sinhala-interface.mp4`)

> සිංහලෙන් ගිටාර් ඉගෙන ගන්න 🇱🇰 මුළු වෙබ් අඩවියම සිංහලෙන්. සම්පූර්ණයෙන්ම නොමිලේ!
> #සිංහල #ගිටාර් #srilanka #sinhalasongs #thanuwa

**YouTube tutorial** (`youtube-tutorial.mp4`)

- Title: `How to learn guitar free with Thanuwa (Sinhala & English songs, tuner, lessons)`
- Description: `Thanuwa is a free guitar school from Sri Lanka. In this video: 0:00 what's inside · how to create
your account · play along with songs · tune with your phone's microphone. Start here: <your link>`
- Tags: guitar, learn guitar, Sri Lanka, Sinhala songs, guitar chords, guitar tuner, beginner guitar

## Posting plan (first two weeks)

- **Day 1:** Intro on all platforms. Pin it on TikTok and Instagram.
- **Day 2:** Tuner (the most useful on its own; tends to be shared).
- **Day 4:** Sinhala interface.
- **Day 6:** Play along.
- **Day 8:** Practice games.
- **Day 10:** Sign up.
- **Day 12:** YouTube tutorial, and share it in Facebook guitar and music groups in Sri Lanka.
- Best times in Sri Lanka: 7–9 pm on weekdays, late morning on weekends.
- Reply to every comment in the first hour; ask people which song they want next, then add it.
- Put the site link in every bio: TikTok, Instagram, YouTube channel, Facebook page.

## Re-recording (after the domain or design changes)

```bash
npm run build
```

```bash
npx vite preview --port 4199
```

```bash
VIDEO_URL=thanuwa.lk npm run videos
```

`VIDEO_URL` is the address shown on the end card. One video: `npm run videos -- tune-with-your-phone`.
The scenes are in `scripts/videos/record.mjs`; captions are plain text there, easy to change.

## Tuning guide video (on the site at /tuning)

`public/videos/tuning-guide.mp4` is a 2-minute, step-by-step "How to tune your guitar" video for
complete beginners, recorded from the real site with an English voiceover and subtitles in English,
Sinhala and Tamil (`tuning-guide.<lang>.vtt`). The voice is the free, open-source Piper voice
"lessac" (github.com/rhasspy/piper, MIT; the voice model from the sherpa-onnx GitHub releases).

To change the words and record it again:

1. Edit `scripts/videos/tuning-guide.txt` (English, one clip per line) and the matching lines in
   `scripts/videos/tuning-guide.subs.json` (Sinhala and Tamil subtitles).
2. Make the voice clips (n0.wav, n1.wav, …):
   ```bash
   pip install piper-tts
   curl -L -o voice.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-en_US-lessac-medium.tar.bz2 && tar xjf voice.tar.bz2
   mkdir -p /tmp/thanuwa-narration
   while IFS='|' read -r i text; do echo "$text" | python3 -m piper -m vits-piper-en_US-lessac-medium/en_US-lessac-medium.onnx -c vits-piper-en_US-lessac-medium/en_US-lessac-medium.onnx.json --length-scale 1.1 --sentence-silence 0.35 -f /tmp/thanuwa-narration/n$i.wav; done < scripts/videos/tuning-guide.txt
   ```
3. Record and write the subtitles:
   ```bash
   npm run build && npx vite preview --port 4199 &
   node scripts/videos/tuning-guide.mjs && python3 scripts/videos/tuning-guide-subs.py
   ```
