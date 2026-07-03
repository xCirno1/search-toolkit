# Security Policy

## Supported versions

The current `main` branch is the only supported development line until formal releases exist.

## Reporting a vulnerability

If GitHub private vulnerability reporting is enabled for the repository, use it. Otherwise, open a minimal public issue asking for a private contact path and avoid posting exploit details publicly.

## Security model

Search Toolkit stores data in `chrome.storage.local`, reads local Chrome history through the `history` permission, and inspects the active tab only when the popup is opened. Optional RDAP lookups contact `rdap.org` only when the RDAP setting and the domain-age field are enabled.

Please flag changes that add remote calls, broaden host permissions, inject page HTML, or store new sensitive fields.
