#!/usr/bin/env python3
"""Patch only a disposable CI checkout. This fixture must never enter a release archive."""
from pathlib import Path
import base64
import os

if os.environ.get("BIZBIZE_STORE_CAPTURE_FIXTURE") != "ci-simulator-only" or os.environ.get("GITHUB_ACTIONS") != "true":
    raise SystemExit("Refusing to add a screenshot fixture outside simulator CI.")
notes = Path("src/features/daily-memories/useDailyMemories.ts")
code = notes.read_text()
needle = "  const [sample, setSample] = useState<DailyMemory[]>([]);"
if code.count(needle) != 1:
    raise SystemExit("Could not find the isolated preview notebook.")
notes.write_text(code.replace(needle, """  const [sample, setSample] = useState<DailyMemory[]>(() => {
    const now = new Date();
    const day = (daysAgo: number) => {
      const at = new Date(now);
      at.setDate(at.getDate() - daysAgo);
      return [at.getFullYear(), at.getMonth() + 1, at.getDate()]
        .map((part, i) => String(part).padStart(i === 0 ? 4 : 2, '0')).join('-');
    };
    return [
      { id: 'store-demo-1', author_id: userId, day: day(0), body: 'Yağmur dinene kadar aynı kahveye sığındık. Sohbetimiz kahveden uzun sürdü.' },
      { id: 'store-demo-2', author_id: 'preview-partner', day: day(2), body: 'Bu akşam birlikte yeni bir yürüyüş yolu keşfettik.' },
    ].map(note => ({ ...note, created_at: now.toISOString(), updated_at: now.toISOString() }));
  });"""))

# Isolated in-memory mock conversation. Keep the real task renderer and voice control,
# but do not record audio, ask for hardware permission, sign in, or write to Firebase.
demo = Path("src/demo.ts")
demo_code = demo.read_text()
task_old = "kind: 'task', body: 'Bir sonraki kahve yerimizi sen seç',"
task_new = "kind: 'task', task_scope: 'shared', task_approvals: ['preview-partner'], body: 'Cumartesi gezisi için buluşma yerimizi seçelim.',"
if demo_code.count(task_old) != 1:
    raise SystemExit("Could not locate the isolated demo task fixture.")
voice_insert = "  ], locations: ["
if demo_code.count(voice_insert) != 1:
    raise SystemExit("Could not locate the isolated demo message list.")
fixture_audio = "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"
demo_code = ('import { Bytes } from "firebase/firestore";\n' +
             demo_code.replace(task_old, task_new).replace(voice_insert,
    f"""    {{ id: 'demo-voice-1', couple_id: DEMO_COUPLE, author_id: 'preview-partner', kind: 'text',
      body: 'Sesli mesaj', voice_bytes: Bytes.fromBase64String('{fixture_audio}'),
      voice_seconds: 8, completed_at: null, memory_id: null, created_at: '2026-10-18T09:35:00Z' }},
""" + voice_insert))
demo.write_text(demo_code)

home = Path("src/screens/Home.tsx")
home_code = home.read_text()
old_gate = "voiceControl={canVoice && message.voice_bytes"
if home_code.count(old_gate) != 1:
    raise SystemExit("Could not locate the voice row fixture gate.")
home.write_text(home_code.replace(old_gate, "voiceControl={(canVoice || app.preview) && message.voice_bytes")
                          .replace(", canVoice, voice, t, receipts.outgoingId, canPhoto", ", canVoice, app.preview, voice, t, receipts.outgoingId, canPhoto"))

store = Path("src/store.tsx")
store_code = store.read_text()
saved_preview = "    const saved = empty ? null : await AsyncStorage.getItem(DEMO_KEY);"
if store_code.count(saved_preview) != 1:
    raise SystemExit("Could not locate the isolated preview cache.")
# Rebuild fixture bytes after every new preview session; AsyncStorage JSON would
# otherwise lose Firebase Bytes methods on app relaunch.
store.write_text(store_code.replace(saved_preview, "    const saved: string | null = await Promise.resolve(null);"))

# Give the first synthetic note the exact same inert AAC fixture as the chat
# message. Expose only its existing playback row, not microphone controls.
notes_code = notes.read_text()
entry_seed = "{ id: 'store-demo-1', author_id: userId, day: day(0), body:"
if notes_code.count(entry_seed) != 1:
    raise SystemExit("Could not attach the voice fixture to the synthetic preview note.")
notes.write_text('import { Bytes } from "firebase/firestore";\n' + notes_code.replace(
    entry_seed, f"{{ id: 'store-demo-1', author_id: userId, day: day(0), voice_bytes: Bytes.fromBase64String('{fixture_audio}'), voice_seconds: 8, body:"))

memories = Path("src/features/daily-memories/DailyMemories.tsx")
memories_code = memories.read_text()
memory_gate = "{canVoice && entry.voice_bytes && <VoicePlayButton"
if memories_code.count(memory_gate) != 1:
    raise SystemExit("Could not locate the memory playback fixture gate.")
memories.write_text(memories_code.replace(memory_gate, "{(canVoice || preview) && entry.voice_bytes && <VoicePlayButton"))

# Original geometric art, not a user photo.
photo_base64 = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAUEBAQEAwUEBAQGBQUGCA0ICAcHCBALDAkNExAUExIQEhIUFx0ZFBYcFhISGiMaHB4fISEhFBkkJyQgJh0gISD/2wBDAQUGBggHCA8ICA8gFRIVICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICD/wAARCAFoAeADASIAAhEBAxEB/8QAHAABAQEAAwEBAQAAAAAAAAAAAAECAwUGBAcI/8QARhAAAgECBAUBBAUIBwkAAwAAAAERAiEDBDFBBRJRYYFxBhORoRQiMrHRBxUWI0JSksFDVGJyoqPhJDREU2XS4vDxRYKT/8QAGgEBAAMBAQEAAAAAAAAAAAAAAAECAwQFBv/EACYRAQACAgEEAgMAAwEAAAAAAAABAgMRMQQSIUETURQyUiJhsUL/2gAMAwEAAhEDEQA/AP6ZnsJMyG+x572ll9Cz1MyJ7AakT2Mp3mBNgNN9AnYzIA1In0My5sNwNSJMz0EgakW6GUw2BqRNuhJ6hzuBZEytEZkTsBqdmGzM9hIGp62EwZncc0AanQeDM3gT2A1PgT2MyJA1O8BMzOxZtoBZQkzOkiQNTZSJnUk3sTbQDU2sJ3M+BzAansJsZkNgal9BPYyJ3A1zWE3MzGxZsBZYm5mb6CV0A1sJ+JJW5JA1N+4m2hmZeglAalaid4kzIm4FnsWTM9hIGp6ETJPgSgNabSJ8mZnYTYCyWTPgSugGpvImxOpJvb7wNT2JPxJMbBMCSE2ZkNkpWS7mZuxIFmdhMaIk9hPYCyWbaGZQmwGua1xzPUzNxIGpkk9iSJ6AWewm9rETEgWVJZ3MyJ6gXR9iz2MyJvcCzDE62JO0QJvoBpu4m38jM9hIGm/gJhmeZCbgWb6FkxJZtMQBqZ2EmZEwBZYn4Em2gkDU9h4Mt9hIGpJPYkiYWgGkyT2uSRIFTE2InfQStQNTcTBmRPYDUztYS0jM9rjm3gCzqW+xnm/1CewGpEmZuALPYsxojO4nYCyWdjLem4kDU7iTM+BPYDUidjMseALO5ZtoZlADU7BMzImwGp7E7RJJ7SJsBmfInsSb6k2LIab6ll9DMyrifiBZLJlMSBZ7BvsSfgSX5A1MCb6Ik27iWBqfJE10Mpss9ANTtsSbGZuWWBdyzbQzLtYXgDUzZkkkskvoBqeiBmbidwNpklPYkvt8BOoGp2JJJvYSwLPYTGxExIGp3sSdSTcTcDUskwtDM2LMAWexZMbdxIGpE9pJNxMgWRJmSyBZEkuSbIDcuNBJmZfoJA1PQk9iSxNgLPYTcyyze4FkTbS5L9CJsDW+pZMy9BIFnQT2M79Sz6Aam2hJ6kvATA1MbEnsZuWQK6tyzuZkTrIGgmjMuBN3YCpw/wABPcksT0gDLCkxOwcbMDWouTTcbTIFljyTaZE9QLLLeTHks2A1tqPJgfIDUxoDPkvaQNNib6mZJaQN3upE+GZnqJApTM21JPUDQILaganwSWZt1RZA1cXnUzbqJXYDW5LzqZ3kvruBXOslM+QwLPRiehJUADU7SPJn1D6gXyPJJE9wLPqL7Mz8xIG+1x5M2uANBJtxSm23ZIypbSpu9EludtlMosFLExEniP8AwlL3ikImdODByFVSVWNU6E9lr/ofbRl8HDX1MNazOrOUHDbJa3KkzMmpmqiiuOaimqNJUmvUu5RD4sXIYdSnCfI1tqmdfi4WJg1OmtNdHszvNzGLhUYuG6K1K+43pmmOVos6PyJN4+BXl8TlqutqupxWOyJiY3C7U2GxjcriLEjQlmbRqTuBsOe5kT6AaHxMyQDU73LPcwPmBqWivWGzPwJNrAQaMkp6oTP3EpXwCTuWdwHYCXHzImBQ9ySE1IF8FumZkSBon3EnyWZQDfsCSJ7AXcD1RJl9AKhPyJJZAXtcbaEm+gkCggnYCsfzJK16CQKH3J3gSBp7DsZlyJtoBQJJzAa7k8Dmc2AF08kUOwkkgUXkS4joSZ21AoIncTcDsOHYCrrqxqkmqbL1O0iTiy1Hu8rh0udJae0nKebkt3WmWUzuQR0G9rAzQbBD1GoAAAcGawFj4DphOtXplbnR7Ho9jpM7T7vOYiUw3zKe519Pbmq9Z9OAgnsSTrXXYum6MzJU+wBDuiNoTcCzceCTbQSBQJJIFHoSbQJjUCSyTJJ3bJNydDV4LJie4n5jQ0JJPckxqxoavIkzPcTfUaG5cxNyTuZ3sxPVjQ1LLJme4m/UaFl+hZsYnuJ7jQ3L1JLhGZ7iYQ0NzFydpJsSw0NFlz1MT3E3GhuXP8iX6mfIkaGvgJZJXUk9xob31I2Z8iWNDUvSQSe8Ce9xoaJLgy2V63gaGpJNvQz5LN9dBoalzYaeTEidBoaCbZmRPcaGlMwJdoJ5E9xoen9AYw63iYNGJEcyVUa6o3tqeSxBsJ+I3ID4oAoQgA3AbnT8Un6VR/cX3s7g6PidfNnXTEOlJeu/8zowR/mvXl8uqFyTG4nud+mjTHqZmLyQaGtBNzMrqJnyNDV+olwZ8iRoanct5Rie9hPcaGpK3fWxie4m92NDMi0mZ2gT2ksNSgZnsJkDVgmpMyyy72Au4Mz2Dc6bgam5bdTMklRoBuV1IicwmdgLMMWJPqTbYDW/QT6GZlFvrAGk1AlSZnoJsBSyjElmYA1KJK0MzawkDU2iRNzKe0WLOwFsWV1MSWWBS+piewlbgaku2piWWYAsrZiURO7JPaANT3LKgxMvQoFlAzInewGpRZRiRPgDvOFY9NeA8CydDn1T/wDfuOwPMZfMV4GNTiUbaqdV0PR4GNh5jCWJhuU9V07Hn58c1nu9SztDkC6AHMqDcAIAAEsYuJThYVWJW4ppUs83Xie8xKq3E1ObH28RzqxqvcYNU0U/aadqn+B1snoYMc1jc+2lY03KJK+JmegTg6VmkWVoY7x8xOyA3O5J8IkzoSemoG5TJK0kk2iCTcDTEonMtyT0SgDUosozNyASdxJmRPYkWewbsJJuBZLPYzL6CQNabSJMyxL6AansJJPYjcoDU9hMGZ7CbgansJMza4m8gVvYszqjM9hIGubRCexmSy+gFlvQS5MzbuWeqAsx6ibGZaE9gNSJMzGwbA1MvoJkzPYvN2AsiWZmEJ7Aam4nqjMieqA03cSZmwm4GrCZRmbCb/zA1InczPYTAFLJmdxIGm7HPlc1iZXF56L0u1VLdqj5hrYiYiY1I9Nls7gZlJU1cuI/2Hr46n06I8g32k+rC4jm8OIxnUpmKvrT5OO/TfzKk1+npQdF+ec1/wAvC+D/ABMV8WzlUctVNH92mZ+Mmf490dsu9xMXDwaOfErVFK3bOmzvE3jU1YOAnThzDq3qX8kddXiYmJVzV11VuImpyZ8HRjwRXzPlaK6amBJmRJ0rNSJMz2LzW0Askn4EnaBPYDU30Ez6bGZEgaT2aCbJJE+qA1PYGZE3sgNS4uriTMscwE30E2gzKBI1N9BJmVqE/MgakTOiMyJWoGp8EnsTvqWe1wE30KZmRIGpE9jMyuqEga2DmNDMpiQLLE30JKT3E9gNTInTQzK12DaelwNSOaNjMrcTcCz2LNjMyJXqBpPoJtoZmxZ7AWeiEmZ6iUBqRJlMNqwGk/gPBJRPUCyyy4M8yE6AabE9jM2E9QNSJgy2JQGpsSbEEwBZLOxmRO4Fmwb3gTBJA02JtBmUE+wGpJL2JKm4TA1sJ7GZUBMDTfYbmZQleQLPYs20MzfsxKAsieomCSBqY2CZm24mfAFl9CzOpmRN+wFnoWYJKgN6AYkTBlT1EkpamNhPYzI2A1O4bgzMXL21AsiWZD0A1MibyTYksDU9UhNzN+oTfUDU+RPYzLFwN7EZmSyBZcDwRt+gloCzcSZnW43A3LE72MKSzOjAsyhNjMuSgW8CexmRNwNSJ0Rm4nuBqRLJLiSSBuepJ9CTcXgCzDewm5Lok9wNS5iBO8k1JIGpDbMyy9gLMBMzNoLL+IFmLwJMz3keQNSxN22jJZ1A1JJ7kvCEgWX2Ez6mZc3EvSQNSJ8kl2uSbagakSZ7ht7AakTYzuJA1OthL0JLF/8A1AWbCbknoSXrIGpc9xL/APWSX6ElgZlQPhYg1/EkXXoJIwBRPyJPQAW09wTRjUCstjIkCiSbiZAoRmLIsRcC76joyajdAWxfJneSAatIkgYFlfAWjUg6sC77F9GZ2AGvUk9yfzG+4F21RbGVZ6MbAWwJrJ5/H9sfZzL5v6PXxGmppNuvDpddC0tNKczO06OYLVrNuIRNojmXobRsLanFgY+BmcGnGy2NRjYVWleHUqqXFtUbZVLT9QQAWV5FnuTwAKW3UzqgBZsUzHUdALZC2vzIhtqBZ+Bd9dSR3Jt0AqiJHlEJAG97sk7yZ2L3Au+o8k82EwBfKEkt0EqZAraGxLwN+wF3DcPW3qTa7G90BfJbGT5c7xHIcNwveZ/N4WXTTqXPWk6o1hav0RMRvxBt9dpE63PFZ/8AKHwvL1OjIZbFztSaXO/1VDUaptNzNrpbnjeIe2HtBn6nOdqyuHKaw8t+rhxGv2n5b+46KdNe3PhjbNWH7I9O5ZMyXc59NVkSZmdIYkaGpYkkzsSdRoamZgTYzIn4DQ1M6CTMyJcXGhqX0sJ2gzImRoamIEmRPRDQ1PYJmZcCRoam4lb+hmegkaGpE9jKZZGhZsPBmQNDUiXBmRI0NT3E7mZk8/xj2v4Twnnwve/Ss1TK9zgueV3tVVpTdQ1qp0LVpa06iETMR5l6Lm6HluL+3PCeHTh5Wr84Y/TCqSoWmtd1o9p0hweD437WcT43TVgYlVOBlG0/cYe8Ntcz1e3RWTg6Cbndj6T3dzWzequ54t7TcX41NGazHJl3/QYP1aNtVrVdTduNoOm3Hkep3VrFY1DnmZnzL6Mnnc5w/M05nJZivAxV+1RVE3Th9VZWdj2HC/yh53AppwuKZanN0yk8XDaorSly2oh20008nh9AUvjrf9oTW814ft3DPaXg/F6qaMnm6ffNJ+5xE6a9G4Sf2mocxJ209T+ezveGe1nHOF0YeFg5r32BRpg4y56YiEp1SXRNI479J/Euiuf+n7PMCb2R4zh35QeF5maeIYVeQqUtO+JS1bdKZu9otqetwcfBzODTjZbGw8bCqmK8OpVUvZ3Rx2x2p+0N62i3EuaRPkk2JJTSzU9NBJmZeg5nEjQ1N3YSZlwJY0NT2EmZ0sW9xoWRMGZ0kSxoakN20My7dRN+40NSJsZlwJgaGpuJtoZlyZxMWjDw6sXFrpw8OhOqqqpwklq2+g0OSdoEqDzPE/bbgmQpxKcHH+m46sqMG9MxK+tpGicS1Oh5DP8A5QOM5mt05KjCyOHKailV16XTdVtb6LbzvTp8lvTO2SsP1HHzGDlsGrGzONRg4VMTXiVKlK8KWzymf/KDwfLUunJUYuexITTS93Rro3VfS+jPzDM5vNZzFWJm81i5jES5VVi1utpdJfqcMtnXTpKx+07YWzzPD1XEPbvjmd5qMCvDyOE+ZRhUzVyvSanuuqj8PL4ldeLi14uJXVXXW3VVVU5bb1be5kHXWla/rDGbTPIOo8gsq/oGXsTozNvQWR4L1GheIM2E3A1L6l2kxYJr0A1qDMx28C2gG5ZPiZ2PLce9ssnwp15XJqnN5ylumpS1RhuN3u52XR3RatLXnVYVtaKxuXqasSimqimuuml1vlpTq+04bhdbJvwzVz8Jz/EM7xPNPNZ7HqxsZpUy0lCWySsv/p9WT9oeN5GPo3Esammmjkporq56aVaypqlLQ6/xJ1yw+eN8P2y/cp+c5P8AKLjLlWf4dRXNd68Cp0xT/dcy9d0emyHtdwHP0pLOrL1w26Mx+rhTGr+r4T/mYWw3rzDWMlZ4l6Ce5N9zFGJh42FTiYddNdFSVVNVLlNPdFlGLRqWryL6mZ21CaQGtRL1MyANP1EuDMo6HjXtVwzgtVWBiVVY+bVM+5w9pTa5noturunBatZtOohEzERuXoNzz/GPa7hPCOfC979KzVMr3OE5h3tU9KbqHq10Pz/i/tbxbi3Phe8+i5WqV7nBccyvap6uzh7ONDz9kduPpfd3NbP/AC9Bxj2u4txZ14TxfouVqle5wXHMrqKnq7OGrJxoef2HcM7a1isaiHNMzPmQDValLITsBuLgPiO483E9EA9IG4HoBTnyeezfD8zTmMlmMTAxV+1Q4lTMPqraOx8/oNtRMb5HtuGflCzuDSsLimWWbplfrcNqitKXNoh2iNNPJ7XhntHwfi1SwspnKffNJ+5r+rXpMJPVqHMSfimuovGpzX6aluPDaua0cv6AvA26n43wz2q43wyijCws177Ao0wsZc9OkJTqkrWTSPZ8P9vuF5l1LP4VeRqUtO+JS1bdKZ12i2px36e9ePLorlrP+nsfuF9Thwcxg5jCpxsvjUY2FVpXh1Kql7ao5JObTZoT0ZmVIlRqBqbCWZnbQgG7jyzqOJ+0fB+FOrDzecpWMk37mhOqrSYaWjcqJg8pnvyiV8zp4Zw9JJqMTMuZUX+rTpfeWa0w3vxClsla8y/Qtjoc97X8AyFLTztOZrhNUZf9Y3eNV9Xw3/I/LeIca4rxXlWfzleNTTpRammb35VCm7vqdeddOkj/ANS57Z/5h7bif5Qs7j01YfC8vTlVLXvcRqutqbW0TiZ11PJ53iOe4jie8z2bxcxVLqXPU2qZ1haL0R8oXodVMdafrDG17W5kC9bjuJZoopNNwPIAa+g3HYBLGw7yI3A/fZWkCTM6EnseE9VpMs+pmVGgkCzfoJRmbwE4A0fDxLi2R4TlXmM7jqhJN00JrnxO1K31X+h5zjXtzk8rTVg8KSzeYTjnqT91Te+6dWm1rzOx+eZzO5vP5h5jO5ivHxX+1W5i8wlsruysdePp5t5t4hz3zRHiHf8AHPbHP8U99lsr/suSrmnlS+vXTb7T29F1hyeY7sDXU9CtYrGquS1ptO5B8QGWVPUb2DsXfuB9OT4jnuH4nvMlm8XLuVU1RU0qmtJWjXr1PS5P2/4rge7pzeDgZuimeZxyV1dLqy2/Z28nkAUtjrbmFovavEv1TJ+3XBMxhTmasXJ4iSbVdDqTe6TpmUu6R6LL5rK5vDeJlcxhY+GnyurDrVST6WPwlaHJg4+NlsZY2Xxa8HEpnlrw6nS1tZrsc1ulrP6y3rnn2/eJudRxX2l4Twiaczj8+Ov6DC+tXtqtFZzdqdj8x/Sbj30P6J+dMb3f70rn1n7f2vn20OoXqVr0vn/KU2z/AMw9PxX224txCcPLP834HTCqmt6a166p6RrDk8xcbQPB2VrWsarDntabeZENxPkFlRj0FvIAD0AAeBYRtJALsB2Q9QFnqxtJSAXwRDT8SJp2TCNqtdRsLSAk3sNwF0kD6Mpnc3kMwsxksxXgYqtzUVRKmYa3VlZ2PW8N9v8AOYFNOHxTLLNKV+tw/qVpTeVo7NRpoeK8DcpbHW/7QvW9q8S/Z+G+0XCOK104eUzVLxmk/dVrlr0bhJ6xDmJ0Poz3GOGcMpbz2dw8CpJVcjc1tNxKpV2p6I/EOo2Ob8Wu+fDb551w/QuJflBwqK68LhWT97FqcbGcJudeVXaa7p30PKZ/2l41xHmpxs9XTh1cy91hfUph6pxqtrydReYBvXFSvEMrZLW5k2AHozVmajwA2pATsPAgKOoC7kaK43HyADYfMPqwEroBceQAHcaMD95m0CexmXAnc8R6rXUSceJiUYeHViYlVNGHQuaqqpwklu2eM457cUYNVeU4MliYlLdNWYqU0q2tHW+7tbdMvTHa86hS14rG5eo4pxnIcIyyxs7jcnNPJRSpqraU2X89Lq5+acc9qc/xrmwf92ybj9RS5lreqqJd9tLK0qTpMbGxsxjVY2Pi142I4mvEqdTe12zjPQx4K08z5lx3yzbxHAPkO0DU6GIPmLQPmA2E2kTYbAOnQWAADoNUPvABruPQdUA3C7DUAE7C2yFhsAASHqBe5PVjYoE9BcCPAE8lDG4DyHoSUldmKsRLT4kTMRypa9a8uTRTpBxvEX7NzDbd5Mz3M5v9Oa2eZ/Vp1Orcm8Iah9TNzzMz5lpV1LVz6mliLdQccMFotML1yWr7fQmn9m4/+nzq2ppV1JdS8X+3RXPHuHMVXdjjWIm72ZpNOYZeJieG9b1txKwBuPJKwNQFYAAWAILjUdgA2HkdwIi2G4fxAO2oF5nVAA4mR4I9COqlO7+A2iZiOWtg4MuumWtTPve0le6FJy0j2/epOp4zx/I8FwX9Ir58xVTzYeBTrXtd7Lu+jiTzPG/biJy3Bez+k1L4pUtel33tozw+JXiYuLViYtdVddbdVVVTltvVtnFj6eZ83ehfNEeKu44z7ScQ4zU6cSv3GWUpYGG3DvK5v3np2tZI6V6h6jwd1axWNQ5JmZncnoxroPI2uSgEWgD00AT6ATtuJSV2A9B5M1Yi2uYddTnZFZtEMrZaw5OZK7cE56N2cNxsU75YTnn1Dn5qY+0rlPnC1sPkTHUT7h9Go0XU4FVUv2mXnq11J74XjPX25kDi97VeVKNe8UXVy3dC8ZaT7b2G5hV0Rc1zU9VJO4Xi9Z4ldvwD0HgErG47BgCb2LaZRG6Vq4OOrEi1K8kTaIZ2yVry5G1SYqxNl8WceurkGU3meHNbNaePA3Llu42GsjwUYHgQJCtcIAB3AfIR1HUaAFfYSPUAQt7QB2A0sSpKJ+JtYidnZnFI+BaLTDWuW1fb6FfSBHc+dNrTU2sRrW5eLx7b1zx7coRx+9/s/Mz7x9ie+F5zUczt2Qd16HDzVN6wRtvVyR3qT1EeoczaVm7k56ImfkcI2I75UnPPqHL7ynZNkeK7RT8TjYK98s5zXn2066pbmCOpu8v4kWm49SNypNrTzJ2LuRSh6kKjG4C1A+jUCw12Ol6qepRq9R1YAQRtJXcMw8ToviRNohS1615lyfcZdVKOKqqp6uSIzm/057Z/5ht4jlxYw3Oo7CLNQUmZnlha9rcyPUT0EpQm46AhQ7AegAXWw3D1G4BDYbwGA9QB4AAWYAX26lVVSerINxtMTMcNquqdmR4lTUW9TIvcnulb5LfZqACFAfEai6sBdyeo3GoDeB8xHYAAPUALADumA1kah6yAAA3kBuBaNQA9BMjcb6ANew1IWLyAHfYToLTcBsNxoAAHeABSBxOonwAIF8igNeoWgGgH0QG7XscTxHFlBiW9WzWbx6dts8Rw5XiJd36GHXU+3oZvBKq6KPtVqn1ZSbS57ZbT7a02IfNXnMFfZmp9UrHBXna3ailU99TKb1hhNodgcdWYwqHFVanorwdZXi4mI/r1urtNjJnOX6Vm/wBPtqz1OlFDdtWfPVmseqfrcqe1KOIIzm8yrNpG2223dnJTj41Fqa3He5xL0HcrvSH20Z6/6yiV1X4HPTmcGuIrSesOx1hDSMkwtFpd13B1FGLiYb+rW12Popz1ajmoVSjXQ0jJHtaLw++dx6HBRmsGtxzOl/2jmVSqUppp7rc0iYnhfe18CRohv0ZIeR4D6AAtR9w2AAQABC6PS5KqqaF9apJd7HA85g0xDdXoiszEco3EPoG+p8Fedra+pQqbXlycNWPjV/axH0hWKTkj0rN4dlVi4dNUVV0p+tzSqpqU01KpdUzpo0gqcNNeCvy/6R3u5kKx1dGZxqNK276O5z056pKK6J9C0ZIW74fbqgfPTnMFty3T6o51VRVPLVTVGsMvExPCdxK7AajUsk1KQAL/APwLWw9RqlYBqNh3Y3AR1HqxHXqAGg7haxIi4DsN5BivGw8NvnrSekbkb0N3B8dWepj6lDbjc+evM41b+3yrpTYpOSIVm0Oyqrow1NdaS7vU4K87gr7KdXooOvbly223cnoZzkn0pN5dh9Nwv3avl+I+m4XSv4I+DYEfJY7pff8ATcL92v4I39Ky++J8mdZPxLtdD5JO+XZPNZf9/wCTL9KwLfrPkzqxsT8knfLtasxg4a+2m/7Nz5688v6Oh+tR8XQd0ROSZJtLmrzONWvt8q6U2OJy5bct7sndApMzPKuwF+RI2RCD1Gq1HoEtwAsPuK/AE7D1EwNQC1uNvQAB4gW1QHZ6AXuWmqqi9FTp7pwZejZY7AfTRncWn7SVS+DOejO4TX1k6H8UddqUvF7QtFpdxTVTV9mpVLqjVjpZaipWj5HLTmcdKFiNx1SZpGX7X73ZtpKW7dWcVeZwKZTxFU42udY66qn9ap1PuCJy/SO99leem1FHo6n/ACOCvM49f7fL/dscMKAZzeZVm0yrbl1Ny3ux6MQS8lVVtp959nDuGZzieO8LKYXPyw6624poT6v+WtjuuDey2YzWJRmeI0PBy6bnCqmmuuOq2Xz+MnuMvl8HK5ajL5fDpw8KhRTSiJl3Yelm/m/iHkv0HT//ACn+R/5D9Bv+qf5P/keyCUuHUkur2K7d34uL6/68b+g//VP8j/yH6D/9U/yP/I9/h8OxcWjnw8bCrp7N/gb/ADTmdOfC+L/AdyfxMX8/9fntXsRGDXycR5sX9mcOKXrZ3e8X2vZnQcR4FxHhn1sxg82Ev6XD+tRtr0u4vB+wfmnMfv4fxf4FXCce84mGntDf4DuUv0dJj/Hw/EKMfGon9Y79bnOs9UvtUJ+jg/R+LeyWTzWLViY+Vqwa5mrFwLc13rZq7esToeL4j7K8RyU4mXX0zC64a+stNafXpOmxpF59S4cnT5MfnmHw05zAqUNun1Rz0V0Vzy1KqOjk6mqmvDxKsOul0V0vldNShp7pme5pGWfbn759u6sO51VOPjU1SsVz3uc1GdxFHNSqrR0LxkhPfD79xc+ajOYNVnNPqhVnMKn7M1ONlBbur9rd0Pp0I2km24S6nwV53FqtQlQl5Z89Vddbmupu++xWckelZvDsqs1gUSubma6XPnrz1X7FCS7nx9ymc5JlWbS3XjYuJauttdNDj8jcd0Z72oPYF1JtqAm4TL6k3AofqNxFu4E13Gw2GgD4F0e4J3WwD7wBa4F19CWkaovoBNR9xYJaEAHcCZAupJ2BdwHggDATcLsAA30K9ZJuOwC5exLwXfUCKCggDXUFG4EnqWNyaDwAH3A7zgvs5meKqnMYj9zlOaHV+1Wt+X7pfzhoL0pa86q6zKZLNZ/HWXymDVi4kc3KoUJbtvQ95wb2ay3DX7/MujM5mzTdP1cN6/Vned/uudpkOHZTh2WWDlMJUqEqq4+tX3b31Z9XoVmXrYelrTzbzIXYJiCHYepFBdxsBaK68Ormw63S9G6XB2OBxWumKcxTzr95WfwOs2KRpO3pcLHwsenmwq1Ul01Rydzy9NVVLToqdLWjTiD7svxTGw4pxl72nSdGvxKzVaLO6nwfLi8Py2Mk+T3b60Wk5MHM4OOpw65e9L1RzbFeE8vM8T9lstnuV4+Xw8y1ZVfYqWtpT0vpJ4biPsTmcGup5HG50k37rG+rUrWScQ5vrB+v9LmcTDoxaHRi0Kql7MtFpYZOnx5OYfgVXCOK0V1UPhuZbpcNrCbXhrU4MfKZvK8v0nLYuDz/AGfeUOmY6SfvNXCstXU2nXQn+ymfLXwitL9XjKp9Go/Ev3uOegj1L8Jgao/bsXhWYqpqw6sOjFoqUVKU01ummdZVwPI0U81fB8CmlbvLqPuJ7mc9DPqX5JoND9OxfZvgmNiPEr4fQqn+5VVQvgmkfPjeyfBsahU0YOJgOZ5sPEbfp9aUTtnPRZPUw/OV0Q3g99+hfC1/xGa/jp/7S/oVwpf8Rmv4qf8AtG1fxMrwPgm5+n0exvDKaKaXwzFraUOqqquX3cM+3L+zGTpw1h4fB8F0074mGm3Peq7I7oXjor+5h+R7HLgZfMZnE93l8DExq0uZ00Uupx1sfseBwSrLc30bIYWBzfa92qaZ9YPr/NOZ/fw/i/wI7oaR0E+5fjVHB+K1100LhuZTqcKcJpeW1C8n1/oxx2f9x/zaPxP12jhGLf3mNSltyqTX5osv9oj/APT/AFHc0joa+5l+W/oXxX+sZX+Kr/tPpwvYfFeFTVjcRpor3VGG6kvMr7j9P/NOW158R+V+BqjhmWob5lVif3qtPhBHc1jo8f0/OMD2KyVOG1mM5j4lc64aVCj0cn1YHshwjCxOatY2OmoVOJXCXf6qR+gfm/J/8n/E/wATl+jZb+r4f8KI7mkdNjj08LhezfBMHEWJTkKHUtFXVVUvKbaZ9P5q4U7/AJtyv/8AGn8D2dOHhYKdVNFGGou0oM/SMt/WMP8AjQ7mkYqRxEP532LsNQavm03HzHoAG4DFgKBqvQgAuuxNVYRoAEjuAGovtALqBFYdkBqwHyLcSAGmpBYvqBJsVElABscmFhYuPi04WBh14uJVpTRS6m/CM08rrpVdVVNE/WaUtLe1p+J+iez1PAqcvHC61VjQ3W8WPfXhtPsrK1iJb4cXyW1vT4+D+yeFgKnMcTSxsVpNYP7NDmb/AL23bXU9UQFXtY8dccarAJGxfUNEKLbEAu8k3uUaoCXixSMvZgNxYDuBVKqTThq6aPswOJY+C1TW/e0/2ndeT4bl3IHc/nbLR9jEfhfiap4rlXUk1iUp7tW+R0mzgEdsLd0u/XEcm/6f/C/wN0Z3K1p8uPTb9633nnJuOsL4jtO56X6Tl/6xh/xo5VVS0qqWmnddzyr9BqR2nc9PXhYWJVzV4VFbjV0pmfo2W3wMP+BHm03S004a0a2OV5nM/wBYxP42NG3oqMPDw593h00TryqDTPOLNZlTGPiXUP6zJ9JzG+YxP42O1Pc9JucbzGXpbTx8NNWadSUHmSjtR3PQV57KUNKrGp6zTdfIxXxPK00zTW6+1NL/AJnQ66l9Ce07ncvi2BDaw8Sejj8Ti/PDdvo/+P8A0Oq3uBqEbl2H52zM/Yw/g/xOOriWaqqbVapT2VKj5nyRYbE6g3Lnqzuarjmx6lH7r5fuMVY2NXS6a8bEqT1TqcHHu0Ngg8D7gLkj8bsC6bkm0l3zQLl8EAvgnpYdbFjYATuAATLJPI+ADyCkAfEF2J6gUgADVbF9SQtB8ABbwQoEgum9yDuBfQtFdeHXTXh1VUV0uVVS4aezJadSfeB6jhftdmss6cLiKeYwEvtpL3itbs9N7312PZZPP5PP4bxMnmKcWlaparXVO60ep+S3nQ3h42LgYqxcHErwsSnSqhtNeURp2YurvTxbzD9hG9zw/DvbHHwow+JYXv6f+ZhpKrfbR7dPJ6/J5/J8Qwve5PMUYtK1Ss6ddU7rR6ldPTx5qZP1l9IWpIGjDZdENgvmAF5Jt0KNWA3JrsC7WAWgNASA0IVjwBNisepLAUE2LIEBSeAKp6jYgn1Ao1dx6k20AWBfA6ACTYuigjADfUr9bk8gUDcj10AtybFuLzAH43uO4Bd80Iu4ACYG9wAFn3AADckgAGPmgAHeCzIAEHgABHwLsABC31AAS2QAAUAB6j7wAIok3g4uNgYqxcDErwq6dK6HDXlAAev4b7ZXpweJ4XRe+w16KXT8XK+B6vLZvLZzBWNlcanGw3vS9HrD6PsAVmHqdLmvee2zmKAQ9FN4LLAAiLaQAEdgAAG7AAj7IvYACbFAAhbyABC7AATUAAXYiAAegsABdgAA0IAAnTYbgAf/2Q=='
# Invoke the real cleaner/renderer. This is generated in disposable CI only.
Path("src/storeCapturePhoto.ts").write_text(
    'import { Bytes } from "firebase/firestore";\n'
    'import { cleanPrivateJpeg } from "./lib/privatePhoto";\n'
    f"const stored = Bytes.fromBase64String('{photo_base64}');\n"
    'const clean = cleanPrivateJpeg(stored.toUint8Array());\n'
    'if (!clean) throw new Error("Invalid storefront JPEG fixture");\n'
    'export const storeCapturePhoto = { photo_bytes: Bytes.fromUint8Array(clean.bytes), '
    'photo_width: clean.width, photo_height: clean.height };\n')
if os.environ.get("RUNNER_TEMP"):
    Path(os.environ["RUNNER_TEMP"], "bizbize-sim-photo.jpg").write_bytes(base64.b64decode(photo_base64))

demo_code = demo.read_text()
if demo_code.count(voice_insert) != 1:
    raise SystemExit("Could not locate the isolated chat photo insertion point.")
demo.write_text('import { storeCapturePhoto } from "./storeCapturePhoto";\n' +
    demo_code.replace(voice_insert, """    { id: 'demo-photo-1', couple_id: DEMO_COUPLE, author_id: DEMO_USER, kind: 'text',
      body: 'Fotoğraf', ...storeCapturePhoto, completed_at: null, memory_id: null, created_at: '2026-10-18T09:36:00Z' },
""" + voice_insert))

notes_code = notes.read_text()
memory_seed = "id: 'store-demo-1', author_id: userId, day: day(0), voice_bytes:"
if notes_code.count(memory_seed) != 1:
    raise SystemExit("Could not find the voice memory photo fixture seed.")
notes.write_text('import { storeCapturePhoto } from "../../storeCapturePhoto";\n' +
    notes_code.replace(memory_seed, memory_seed.replace("voice_bytes:", "...storeCapturePhoto, voice_bytes:")))

home_code = home.read_text()
chat_photo_gate = ": canPhoto && message.couple_id"
picker_gate = "{canPhoto && <PrivatePhotoPicker"
if any(home_code.count(pattern) != 1 for pattern in (chat_photo_gate, picker_gate)):
    raise SystemExit("Could not find the chat photo renderer and selector gates.")
home.write_text(home_code.replace(chat_photo_gate, ": (canPhoto || app.preview) && message.couple_id")
    .replace(picker_gate, "{(canPhoto || app.preview) && <PrivatePhotoPicker")
    .replace("onSelect={(p,description)=>sendPhoto(p,false,description)}", "onSelect={app.preview ? async () => {} : (p,description)=>sendPhoto(p,false,description)}"))

memories_code = memories.read_text()
postcard_gate = "const hasPhoto=canPhoto && !!entry.photo_bytes;"
if memories_code.count(postcard_gate) != 1:
    raise SystemExit("Could not find the real postcard rendering gate.")
memories.write_text(memories_code.replace(postcard_gate, "const hasPhoto=(canPhoto || preview) && !!entry.photo_bytes;"))

# Expose test AX leaves under the inline button in the disposable capture build.
# This changes no pixels and is not needed in production.
photo_component = Path("src/components/PrivatePhoto.tsx")
photo_text = photo_component.read_text()
photo_component.write_text(photo_text.replace(
    'accessibilityLabel={t(\'Fotoğraf\')} resizeMode="contain"',
    'testID="store-capture-open-photo-image" accessible accessibilityLabel={t(\'Fotoğraf\')} resizeMode="contain"'
))

# Synthetic display names and two extra independent message receipt states.
import re
profiles = Path("src/components/PairProfileProvider.tsx")
profile_source = profiles.read_text()
profile_key = "names: snapshot?.scope === scope ? snapshot.names : {},"
if profile_source.count(profile_key) != 1:
    raise SystemExit("Could not locate the preview display names")
profiles.write_text(profile_source.replace(profile_key,
    "names: preview ? { [uid]: 'Deniz', 'preview-partner': 'Duru' } : snapshot?.scope === scope ? snapshot.names : {},"))

seed = demo.read_text()
seed = re.sub(r"photo_url: 'https?://[^']*'", "photo_url: ''", seed)
seed = re.sub(r"'2026-10-18T09:([0-9]{2}):00Z'", r"at(\1)", seed)
make = "export function makeDemo(empty = false): SharedData {"
if seed.count(make) != 1:
    raise SystemExit("Could not locate the isolated demo construction")
seed = seed.replace(make, make + """
  const at = (minute: number) => {
    const day = new Date();
    day.setHours(9, minute, 0, 0);
    return day.toISOString();
  };
""")
seed = seed.replace("  ], locations: [", """    { id: 'store-delivered', couple_id: DEMO_COUPLE, author_id: DEMO_USER, kind: 'text', body: 'Cumartesiye küçük bir sürprizim var.', sync: { accepted: true, fresh: false, delivered: true }, completed_at: null, memory_id: null, created_at: at(37) },
    { id: 'store-sent', couple_id: DEMO_COUPLE, author_id: DEMO_USER, kind: 'text', body: 'İpucu: Birlikte yaptığımız ilk şey!', sync: { accepted: true, fresh: false, delivered: false }, completed_at: null, memory_id: null, created_at: at(38) },
  ], locations: [""")

# Keep the first-screen chat centered on meaningful receipt states and voice.
# The larger image is still a real chat row and is captured separately.
left, rest = seed.split("  ], messages: [\n", 1)
message_rows, right = rest.split("  ], locations: [", 1)
entries = re.split(r"(?=^    \{ id: ')", message_rows, flags=re.MULTILINE)
by_id = {re.search(r"\{ id: '([^']+)'", row).group(1): row for row in entries if row.strip()}
ordered = ['demo-photo-1', 'demo-task-1', 'demo-msg-1', 'demo-voice-1', 'demo-msg-2', 'store-delivered', 'store-sent']
if set(ordered) != set(by_id):
    raise SystemExit("Unexpected synthetic message row identities")
seed = left + "  ], messages: [\n" + "".join(
    re.sub(r"created_at: at\(\d+\)", f"created_at: at({30+i})", by_id[id])
    for i, id in enumerate(ordered)
) + "  ], locations: [" + right
demo.write_text(seed)
