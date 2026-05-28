"""Input sanitization for user-generated content.

Strips HTML tags and control characters from strings.
Uses stdlib only — no extra dependencies.
"""
import re

# Matches any HTML/XML tag
_HTML_TAG_RE = re.compile(r"<[^>]+>")
# Matches control characters except tab/newline/carriage-return
_CONTROL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def sanitize_str(value: str) -> str:
    """Strip HTML tags and control characters from a string."""
    value = _HTML_TAG_RE.sub("", value)
    value = _CONTROL_CHAR_RE.sub("", value)
    return value.strip()


def sanitize_dict(value: dict) -> dict:
    """Sanitize all string values in a dict (e.g. multilingual name/description)."""
    return {k: sanitize_str(v) if isinstance(v, str) else v for k, v in value.items()}
