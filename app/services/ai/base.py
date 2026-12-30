from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import List, Literal


@dataclass(frozen=True)
class ChatMessage:
    role: Literal["user", "assistant"]
    content: str


@dataclass(frozen=True)
class LLMResponse:
    text: str
    model_used: str
    used_fallback: bool


class BaseAIProvider(ABC):
    @abstractmethod
    def generate_chat_response(
        self,
        system_instruction: str,
        messages: List[ChatMessage],
        temperature: float = 0.2,
        max_output_tokens: int = 1024,
    ) -> LLMResponse:
        pass

    @abstractmethod
    def embed_text(
        self,
        text: str,
        task_type: Literal["document", "query"] = "query",
    ) -> List[float]:
        pass
