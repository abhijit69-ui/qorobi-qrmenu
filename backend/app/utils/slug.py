from slugify import slugify


def generate_slug(name: str) -> str:
    """
    "The Brew House — Orchard Rd" → "the-brew-house-orchard-rd"
    Transliterates Unicode (Thai, Arabic, etc.) to ASCII.
    """
    return slugify(name)