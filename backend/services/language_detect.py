import langdetect

def detect_language(text: str) -> str:
    """Returns 'ar' or 'en' based on langdetect. Defaults to 'en' if unsure."""
    try:
        lang = langdetect.detect(text)
        if lang == 'ar':
            return 'ar'
        return 'en'
    except Exception:
        return 'en'
