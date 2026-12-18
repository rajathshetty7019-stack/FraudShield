import re
import ipaddress

from urllib.parse import urlsplit


def analyze_url(url: str):

    url = url.strip()

    if not url:
        raise ValueError("Please enter a valid URL.")

    if len(url) > 2048:
        raise ValueError("URL is too long.")

    if any(char.isspace() for char in url):
        raise ValueError("URL must not contain spaces.")

    if "://" not in url:
        url = "https://" + url

    parsed = urlsplit(url)

    if parsed.scheme not in ("http", "https"):
        raise ValueError("Only HTTP and HTTPS URLs are supported.")

    hostname = parsed.hostname

    if not hostname:
        raise ValueError("Invalid website URL.")

    hostname = hostname.lower()

    score = 0
    indicators = []
    passed_checks = []


    # 1. HTTPS connection

    if parsed.scheme == "https":

        passed_checks.append(
            "URL uses the HTTPS scheme."
        )

    else:

        score += 20

        indicators.append(
            "URL uses unencrypted HTTP."
        )


    # 2. IP address instead of domain

    try:

        ipaddress.ip_address(hostname)

        score += 25

        indicators.append(
            "URL uses an IP address instead of a domain."
        )

    except ValueError:

        passed_checks.append(
            "Hostname is not a direct IP address."
        )


    # 3. Suspicious keywords

    suspicious_words = [
        "login",
        "verify",
        "password",
        "update",
        "secure",
        "account",
        "banking",
        "wallet",
        "urgent",
        "reward",
        "confirm",
        "signin"
    ]

    matched_words = [
        word for word in suspicious_words
        if word in url.lower()
    ]

    if matched_words:

        score += min(len(matched_words) * 15, 30)

        indicators.append(
            "Potentially suspicious keywords: "
            + ", ".join(matched_words)
        )

    else:

        passed_checks.append(
            "No configured suspicious keywords detected."
        )


    # 4. Unusually long URL

    if len(url) > 100:

        score += 15

        indicators.append(
            "URL is unusually long."
        )


    # 5. Embedded user information

    if parsed.username is not None:

        score += 25

        indicators.append(
            "URL contains embedded user information."
        )


    # 6. Multiple subdomains

    if hostname.count(".") > 3:

        score += 15

        indicators.append(
            "Hostname contains multiple subdomains."
        )


    # 7. Multiple hyphens

    if hostname.count("-") >= 2:

        score += 15

        indicators.append(
            "Hostname contains multiple hyphens."
        )


    # 8. URL encoding

    if re.search(r"%[0-9a-fA-F]{2}", url):

        score += 10

        indicators.append(
            "URL contains encoded characters."
        )


    # 9. Internationalized domain indicator

    if "xn--" in hostname or not hostname.isascii():

        score += 15

        indicators.append(
            "Internationalized hostname requires additional verification."
        )


    # Final risk score

    score = min(score, 100)

    if score >= 60:

        risk_level = "High Risk"

        recommendation = (
            "Avoid entering sensitive information. "
            "Verify the website through an official source."
        )

    elif score >= 30:

        risk_level = "Medium Risk"

        recommendation = (
            "Proceed with caution and verify "
            "the website independently."
        )

    else:

        risk_level = "Low Risk"

        recommendation = (
            "Few configured warning indicators were found. "
            "This does not guarantee website safety."
        )


    return {
        "url": url,
        "domain": hostname,
        "https": parsed.scheme == "https",
        "risk_score": score,
        "risk_level": risk_level,
        "indicators": indicators,
        "passed_checks": passed_checks,
        "recommendation": recommendation,
        "analysis_type": "Rule-based URL analysis"
    }