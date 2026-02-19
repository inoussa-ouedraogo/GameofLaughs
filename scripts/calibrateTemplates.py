from __future__ import annotations

import json
import math
import os
import subprocess
from array import array
from pathlib import Path
from typing import Dict, List


SAMPLE_RATE = 16000
WINDOW_SEC = 0.1
DEFAULT_DB_FLOOR = -60.0

RANGES = {
    "avgEnergy": {"min": -50.0, "max": -5.0},
    "energyVariance": {"min": 0.0, "max": 200.0},
    "laughBurstRate": {"min": 0.0, "max": 6.0},
    "avgPitch": {"min": 0.8, "max": 6.0},
}

TEMPLATE_FILES: Dict[str, List[str]] = {
    "sunny": [
        "sunny/happy_1.mp3",
        "sunny/happy_2.mp3",
        "sunny/f0124_0_laughter.mp3",
        "sunny/f1299_0_laughter.mp3",
        "sunny/f1305_0_laughter.mp3",
        "sunny/m1382_0_laughter.mp3",
        "sunny/m1383_0_laughter.mp3",
        "sunny/m1389_0_laughter.mp3",
        "sunny/m1393_0_laughter.mp3",
        "sunny/m1394_0_laughter.mp3",
    ],
    "cackle": [
        "cackle/chaos_2.mp3",
        "cackle/chaos_3.mp3",
        "cackle/f0525_0_laughter.mp3",
        "cackle/f0569_0_laughter.mp3",
        "cackle/f0642_0_laughter.mp3",
        "cackle/m2361_0_laughter.mp3",
        "cackle/m2534_0_laughter.mp3",
        "cackle/m2971_0_laughter.mp3",
    ],
    "breathy": [
        # Filled dynamically from assets/templates/breathy
    ],
}


def clamp(value: float, min_value: float, max_value: float) -> float:
    return min(max_value, max(min_value, value))


def mean(values: List[float]) -> float:
    if not values:
        return 0.0
    return sum(values) / len(values)


def variance(values: List[float], average: float | None = None) -> float:
    if not values:
        return 0.0
    avg = average if average is not None else mean(values)
    return sum((value - avg) ** 2 for value in values) / len(values)


def normalize_range(value: float, min_value: float, max_value: float) -> float:
    if max_value == min_value:
        return 0.0
    return clamp((value - min_value) / (max_value - min_value), 0.0, 1.0)


def estimate_modulation_hz(values: List[float], interval_sec: float) -> float:
    if len(values) < 6 or interval_sec <= 0:
        return 0.0
    avg = mean(values)
    centered = [value - avg for value in values]
    variance_value = variance(centered, 0.0)
    std = math.sqrt(variance_value)
    if std < 0.001:
        return 0.0
    normalized = [value / std for value in centered]
    min_lag = max(2, round(0.2 / interval_sec))
    max_lag = min(len(normalized) - 2, round(1.2 / interval_sec))
    best_lag = 0
    best_score = 0.0
    for lag in range(min_lag, max_lag + 1):
        total = 0.0
        n = len(normalized) - lag
        for i in range(n):
            total += normalized[i] * normalized[i + lag]
        score = total / n
        if score > best_score:
            best_score = score
            best_lag = lag
    if best_lag == 0 or best_score < 0.1:
        return 0.0
    return 1.0 / (best_lag * interval_sec)


def detect_burst_rate(values: List[float], timestamps_ms: List[int], duration_sec: float) -> float:
    if not values or duration_sec <= 0:
        return 0.0
    avg = mean(values)
    std = math.sqrt(variance(values, avg))
    threshold = avg + max(std * 0.75, 3.0)
    bursts = 0
    last_burst_time = -1e9
    min_gap_sec = 0.25
    for db, ts in zip(values, timestamps_ms):
        time_sec = ts / 1000.0
        if db > threshold and time_sec - last_burst_time >= min_gap_sec:
            bursts += 1
            last_burst_time = time_sec
    return bursts / duration_sec


def decode_audio(ffmpeg: Path, audio_path: Path) -> List[float]:
    cmd = [
        str(ffmpeg),
        "-y",
        "-i",
        str(audio_path),
        "-ac",
        "1",
        "-ar",
        str(SAMPLE_RATE),
        "-f",
        "s16le",
        "-",
    ]
    proc = subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    data = proc.stdout
    samples = array("h")
    samples.frombytes(data)
    return [value / 32768.0 for value in samples]


def build_db_series(samples: List[float]) -> tuple[list[float], list[int], float]:
    if not samples:
        return [], [], 0.0
    window_size = max(1, int(SAMPLE_RATE * WINDOW_SEC))
    values: List[float] = []
    timestamps_ms: List[int] = []
    total_windows = (len(samples) + window_size - 1) // window_size
    for idx in range(total_windows):
        start = idx * window_size
        end = min(start + window_size, len(samples))
        frame = samples[start:end]
        if not frame:
            continue
        mean_square = sum(x * x for x in frame) / len(frame)
        rms = math.sqrt(mean_square)
        db = 20.0 * math.log10(max(rms, 1e-6))
        db = clamp(db, DEFAULT_DB_FLOOR, 0.0)
        values.append(db)
        timestamps_ms.append(int(idx * WINDOW_SEC * 1000))
    duration_sec = max(len(samples) / SAMPLE_RATE, 0.1)
    return values, timestamps_ms, duration_sec


def extract_features(samples: List[float]) -> dict:
    db_values, timestamps, duration_sec = build_db_series(samples)
    if not db_values:
        return {
            "avgEnergy": DEFAULT_DB_FLOOR,
            "energyVariance": 0.0,
            "laughBurstRate": 0.0,
            "avgPitch": 0.0,
            "durationSec": duration_sec,
        }
    avg_energy = mean(db_values)
    energy_variance = variance(db_values, avg_energy)
    interval_sec = WINDOW_SEC
    laugh_burst_rate = detect_burst_rate(db_values, timestamps, duration_sec)
    avg_pitch = estimate_modulation_hz(db_values, interval_sec)
    return {
        "avgEnergy": avg_energy,
        "energyVariance": energy_variance,
        "laughBurstRate": laugh_burst_rate,
        "avgPitch": avg_pitch,
        "durationSec": duration_sec,
    }


def normalize_features(features: dict) -> dict:
    return {
        "avgEnergy": normalize_range(features["avgEnergy"], RANGES["avgEnergy"]["min"], RANGES["avgEnergy"]["max"]),
        "energyVariance": normalize_range(
            features["energyVariance"], RANGES["energyVariance"]["min"], RANGES["energyVariance"]["max"]
        ),
        "laughBurstRate": normalize_range(
            features["laughBurstRate"], RANGES["laughBurstRate"]["min"], RANGES["laughBurstRate"]["max"]
        ),
        "avgPitch": normalize_range(features["avgPitch"], RANGES["avgPitch"]["min"], RANGES["avgPitch"]["max"]),
    }


def average_features(feature_list: List[dict]) -> dict:
    if not feature_list:
        return {key: 0.0 for key in RANGES}
    keys = ["avgEnergy", "energyVariance", "laughBurstRate", "avgPitch"]
    result = {}
    for key in keys:
        result[key] = sum(item[key] for item in feature_list) / len(feature_list)
    return result


def main() -> None:
    repo_root = Path(__file__).resolve().parents[1]
    ffmpeg = Path(os.environ["LOCALAPPDATA"]) / "Microsoft" / "WinGet" / "Packages" / "Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe" / "ffmpeg-8.0.1-full_build" / "bin" / "ffmpeg.exe"
    if not ffmpeg.exists():
        raise SystemExit(f"ffmpeg not found: {ffmpeg}")

    signatures_path = repo_root / "src" / "data" / "template_signatures.json"
    templates_dir = repo_root / "assets" / "templates"

    data = json.loads(signatures_path.read_text(encoding="utf-8"))
    templates = data.get("templates", [])

    for template in templates:
        template_id = template.get("id")
        if template_id not in TEMPLATE_FILES:
            continue
        files = TEMPLATE_FILES[template_id]
        if template_id == "breathy" and not files:
            breathy_dir = templates_dir / "breathy"
            files = sorted(
                [
                    f"breathy/{path.name}"
                    for path in breathy_dir.glob("*.mp3")
                    if path.is_file()
                ]
            )
            if not files:
                raise SystemExit(f"No breathy files found in {breathy_dir}")
        normalized_list = []
        for filename in files:
            audio_path = templates_dir / filename
            if not audio_path.exists():
                raise SystemExit(f"Missing audio: {audio_path}")
            samples = decode_audio(ffmpeg, audio_path)
            raw = extract_features(samples)
            normalized = normalize_features(raw)
            normalized_list.append(normalized)

        averaged = average_features(normalized_list)
        template["audioFile"] = files[0]
        template["features"] = {
            "avgEnergy": round(averaged["avgEnergy"], 4),
            "energyVariance": round(averaged["energyVariance"], 4),
            "laughBurstRate": round(averaged["laughBurstRate"], 4),
            "avgPitch": round(averaged["avgPitch"], 4),
        }

    signatures_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print("Template signatures updated.")


if __name__ == "__main__":
    main()
