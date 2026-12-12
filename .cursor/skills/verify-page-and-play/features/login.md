## Sub-features
Login form entry.

## How to get to it (user POV)
Click Login in the header.

## Driving it with HTTP and the browser
The smoke runner checks that the login route renders a password field. For auth changes, use an authorized test account and confirm the post-login state in the browser.

## Gotchas
The CI smoke has no real credentials. It cannot verify account authentication or OAuth.
