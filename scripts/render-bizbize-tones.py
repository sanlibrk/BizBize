"""Render original BizBize notification tones, with no sampled audio."""
from math import exp, pi, sin
from pathlib import Path
import struct
import wave

RATE = 24000
OUT = Path(__file__).resolve().parents[1] / "assets" / "notification-tones"

# onset, duration, frequency (Hz), gain, decay, attack (seconds), partials
REX = [
    (0.014, 0.215, 607, 1.0, 11.5, 0.008, ((1.0, .83), (2.0, .26), (2.51, .08))),
    (0.132, 0.25, 823, .79, 11.0, 0.009, ((1.0, .88), (2.0, .16), (3.03, .055))),
]
TEDDY = [
    (0.016, 0.34, 426, 1.0, 5.8, 0.017, ((1.0, .92), (2.0, .08), (3.01, .025))),
    (0.112, 0.37, 531, .76, 5.1, 0.023, ((1.0, .91), (2.0, .105), (3.0, .02))),
]
BIZ_BIZE = [
    (0.016, 0.27, 563, .92, 9.0, 0.011, ((1.0, .91), (2.0, .14), (3.17, .08))),
    (0.168, 0.37, 741, 1.0, 6.7, 0.014, ((1.0, .88), (2.0, .18), (2.79, .07))),
]

CAM = [
    (0.013, 0.36, 1127, .88, 12.3, 0.006, ((1.0, .90), (2.17, .19), (2.88, .07))),
    (0.082, 0.23, 1511, .34, 14.8, 0.008, ((1.0, .88), (1.79, .19))),
]
AHSAP = [
    (0.012, 0.135, 316, .94, 32.0, 0.004, ((1.0, .74), (1.68, .32), (2.39, .20), (4.1, .075))),
    (0.12, 0.17, 272, .74, 26.0, 0.005, ((1.0, .79), (1.65, .33), (2.38, .13), (4.05, .055))),
]
PIYANO = [
    (0.016, 0.33, 344, .74, 7.8, 0.014, ((1.0, .88), (2.0, .11), (3.0, .05), (4.01, .035))),
    (0.102, 0.31, 409, .82, 7.4, 0.012, ((1.0, .87), (2.0, .15), (3.0, .07), (4.0, .03))),
    (0.184, 0.40, 514, 1.0, 6.0, 0.014, ((1.0, .94), (2.0, .12), (3.01, .07), (4.0, .02))),
]

# Seven more palettes: falling drop, spark, airy swell, warm two-tone,
# octave orbit, hushed ping, and bouncy bead.
MORE = {
    "biz_damla.wav": [
        (.012,.17,946,.72,26,.006,((1.0,.88),(2.01,.12))),
        (.080,.24,661,1.,15,.006,((1.0,.94),(1.49,.18),(2.7,.07))),
    ],
    "biz_kivilcim.wav": [
        (.011,.18,1244,1.,21,.004,((1.0,.88),(1.51,.2),(2.21,.065))),
        (.058,.25,1779,.43,16,.006,((1.0,.91),(1.83,.10))),
        (.111,.215,1432,.43,18,.009,((1.0,.88),(2.01,.13))),
    ],
    "biz_esinti.wav": [
        (.016,.36,620,1.,5.2,.045,((1.0,.74),(1.01,.24),(2.05,.09),(3.13,.02))),
        (.127,.32,640,.64,5.6,.055,((1.0,.91),(1.99,.08),(2.97,.05))),
    ],
    "biz_canim.wav": [
        (.017,.27,378,.83,7.4,.017,((1.0,.88),(2.01,.14),(3.1,.055))),
        (.124,.345,567,1.,6.4,.017,((1.0,.86),(2.01,.17),(3.03,.06))),
        (.199,.27,755,.32,10.1,.017,((1.0,.95),(2.03,.045))),
    ],
    "biz_yorunge.wav": [
        (.015,.29,483,.72,8.1,.021,((1.0,.92),(1.51,.16),(2.02,.05))),
        (.081,.26,969,.59,9.8,.014,((1.0,.93),(1.99,.06))),
        (.166,.32,725,1.,7.7,.024,((1.0,.83),(1.48,.19),(2.05,.07))),
    ],
    "biz_fisilti.wav": [
        (.022,.36,567,1.,6.6,.031,((1.0,.90),(1.004,.21),(2.03,.025))),
        (.126,.29,853,.21,7.9,.041,((1.0,.94),(2.05,.015))),
    ],
    "biz_boncuk.wav": [
        (.013,.14,530,.72,22,.007,((1.0,.88),(1.71,.26),(2.37,.12))),
        (.105,.14,706,1.,24,.006,((1.0,.86),(1.91,.21),(2.7,.10))),
        (.197,.18,594,.76,19,.007,((1.0,.88),(1.73,.25),(2.54,.085))),
    ],
}

def render(name, notes):
    total = max(onset + dur for onset, dur, *_ in notes) + .027
    samples = [0.0] * round(total * RATE)
    for onset, dur, freq, gain, decay, attack, partials in notes:
        first = round(onset * RATE)
        for i in range(round(dur * RATE)):
            t = i / RATE
            rise = sin(.5 * pi * min(1.0, t / attack)) ** 2
            tail = sin(.5 * pi * min(1.0, (dur - t) / .065)) ** 2
            oscillator = sum(amp * exp(-t * (ratio-1) * 5) * sin(2*pi*freq*ratio*t)
                             for ratio, amp in partials)
            samples[first + i] += oscillator * gain * rise * tail * exp(-decay * t)
    peak = max(map(abs, samples))
    pcm = [round(sample * .68 * 32767 / peak) for sample in samples]
    with wave.open(str(OUT / name), "wb") as output:
        output.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        output.writeframes(struct.pack(f"<{len(pcm)}h", *pcm))

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, notes in (("biz_rex.wav", REX), ("biz_teddy.wav", TEDDY), ("biz_bize.wav", BIZ_BIZE),
                        ("biz_cam.wav", CAM), ("biz_ahsap.wav", AHSAP), ("biz_piyano.wav", PIYANO)):
        render(name, notes)
    for name, notes in MORE.items():
        render(name, notes)
