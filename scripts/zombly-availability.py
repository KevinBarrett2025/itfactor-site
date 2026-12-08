"""Render the reversible Zombly storefront state in its static page."""
from argparse import ArgumentParser
from pathlib import Path

STATES = {
    "coming-soon": {
        "label": "Coming soon for iPhone",
        "lead": "Zombly is an independent iPhone app for select legacy Yummly Bluetooth probes. When it launches, you’ll be able to check for free whether your iPhone can connect to your probe and display a reading.",
        "description": "Coming soon for iPhone. Zombly is an independent app for select legacy Yummly Bluetooth probes. Learn how the free compatibility check will work.",
        "action": ('/zombly/safety-and-compatibility', 'Read the compatibility guide'),
    },
    "available": {
        "label": "Available on the U.S. App Store",
        "lead": "Zombly is an independent iPhone app for select legacy Yummly Bluetooth probes. Download it to check for free whether your iPhone can connect to your probe and display a reading.",
        "description": "Zombly is available for iPhone on the U.S. App Store. Check for free whether your legacy Yummly Bluetooth probe connects and shows a reading.",
        "action": ('https://apps.apple.com/us/app/id6805069958', 'Download Zombly on the App Store'),
    },
}


def slots(state, copy):
    href, label = copy["action"]
    return (
        (f'data-zombly-availability="{state}"', 1),
        (f'<p class="zombly-availability">{copy["label"]}</p>', 1),
        (f'<p class="lead">{copy["lead"]}</p>', 1),
        (f'content="{copy["description"]}"', 3),
        (f'href="{href}" data-zombly-action>{label}</a>', 1),
    )


def render(html, target):
    current = next(
        (state for state in STATES if f'data-zombly-availability="{state}"' in html),
        None,
    )
    if current is None:
        raise ValueError("The Zombly overview has no known availability state")
    previous = slots(current, STATES[current])
    for (old, count), (new, _) in zip(previous, slots(target, STATES[target])):
        if html.count(old) != count:
            raise ValueError("The overview does not match its availability source")
        html = html.replace(old, new)
    return html


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("state", choices=STATES)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    page = Path(__file__).resolve().parents[1] / "zombly.html"
    (args.output or page).write_text(render(page.read_text(), args.state))
