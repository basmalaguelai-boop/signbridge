"""Wire formats shared by the app and the service.

The frame format is deliberately narrow: 21 landmarks per hand, three numbers
each, in the pixel space MediaPipe produced. No video, no pixels, no face
image — the app never has to send a recording for a reading.
"""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field, field_validator

HAND_DIM = 21 * 3


class Frame(BaseModel):
    """One sampled video frame."""

    t: float = Field(description="Timestamp in milliseconds, from the app's clock.")
    l: Optional[List[float]] = Field(default=None, description="Left hand, 63 numbers, wrist first.")
    r: Optional[List[float]] = Field(default=None, description="Right hand, 63 numbers, wrist first.")

    @field_validator("l", "r")
    @classmethod
    def _right_length(cls, value: Optional[List[float]]) -> Optional[List[float]]:
        if value is not None and len(value) != HAND_DIM:
            raise ValueError(f"a hand needs {HAND_DIM} numbers")
        return value


class RecognizeRequest(BaseModel):
    frames: List[Frame] = Field(min_length=1, max_length=240)
    fps: float = Field(default=30.0, gt=0, le=120)
    dominance: Literal["left", "right"] = "right"
    # Optional conversation context, oldest first, so the decoder can prefer a
    # gloss that fits what is being discussed. Never overrides the image.
    context: List[str] = Field(default_factory=list, max_length=4)


class SignPrediction(BaseModel):
    gloss: str
    confidence: float
    start: int = Field(description="First frame index of the segment.")
    end: int = Field(description="Last frame index of the segment.")
    uncertain: bool = False


class FingerspellingRun(BaseModel):
    text: str
    confidence: float
    start: int
    end: int


class RecognizeResponse(BaseModel):
    ready: bool
    model: Optional[str] = None
    signs: List[SignPrediction] = Field(default_factory=list)
    fingerspelling: List[FingerspellingRun] = Field(default_factory=list)
    unknown: int = Field(default=0, description="Segments that matched no supported sign.")
    latency_ms: int = 0
    note: str = ""


class HealthResponse(BaseModel):
    ready: bool
    model: Optional[str] = None
    vocabulary: int = 0
    fingerspelling: bool = False
    device: str = "cpu"
    reason: str = ""