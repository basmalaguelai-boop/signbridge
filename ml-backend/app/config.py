"""Runtime configuration, read once from the environment.

Every value has a safe default so the container starts and can report why it is
not ready, rather than crashing on a missing variable.
"""

import os
from dataclasses import dataclass
from pathlib import Path


def _int(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name, default))
    except ValueError:
        return default


def _float(name: str, default: float) -> float:
    try:
        return float(os.environ.get(name, default))
    except ValueError:
        return default


@dataclass(frozen=True)
class Settings:
    # Shared secret. The app sends it as `Authorization: Bearer <key>`.
    api_key: str = os.environ.get("ASL_API_KEY", "")
    model_dir: Path = Path(os.environ.get("ASL_MODEL_DIR", "models"))
    device: str = os.environ.get("ASL_DEVICE", "cpu")

    # Longest window the recogniser will look at, in frames. At 30 fps this is
    # about four seconds, which is one signed sentence.
    max_frames: int = _int("ASL_MAX_FRAMES", 120)
    min_frames: int = _int("ASL_MIN_FRAMES", 8)

    # A segment shorter than this many frames is treated as a transition, not a sign.
    min_segment_frames: int = _int("ASL_MIN_SEGMENT_FRAMES", 3)
    # Below this mean probability a sign is reported as uncertain.
    uncertain_below: float = _float("ASL_UNCERTAIN_BELOW", 0.55)
    # Below this it is reported as unknown and left out of the sentence.
    unknown_below: float = _float("ASL_UNKNOWN_BELOW", 0.30)

    @property
    def islr_checkpoint(self) -> Path:
        return self.model_dir / "islr.pt"

    @property
    def fingerspelling_checkpoint(self) -> Path:
        return self.model_dir / "fingerspelling.pt"

    @property
    def vocab_file(self) -> Path:
        return self.model_dir / "vocab.json"


settings = Settings()