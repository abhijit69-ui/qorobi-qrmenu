import re


def generate_slug(name: str) -> str:
    """
    "The Brew House — Orchard Rd" → "the-brew-house-orchard-rd"
    """
    slug = name.lower()
    slug = re.sub(r"[^\w\s-]", "", slug)       # remove special chars
    slug = re.sub(r"[\s_-]+", "-", slug)        # spaces/underscores to hyphens
    slug = slug.strip("-")                       # trim leading/trailing hyphens
    return slug