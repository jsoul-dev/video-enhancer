# Video Enhancer — Excluded Hosts

Personal list of excluded hosts for [Video Enhancer](https://github.com/jsoul-dev/video-enhancer) stored in [`excluded-hosts.txt`](./excluded-hosts.txt). Subdomains match automatically (for example, `twitch.tv` covers `*.twitch.tv`), and YouTube embeds respect their embedding parent site's exclusion.

## Excluded Hosts

Copy directly using the code block button:

```text
192.168.100.6
facebook.com
github.com
twitch.tv
x.com
```

## Raw URL

For direct remote import in Video Enhancer:

```text
https://raw.githubusercontent.com/jsoul-dev/video-enhancer/hosts/excluded-hosts.txt
```

## How to Import

1. Press `Alt+Shift+V` on any page (or open **Video Enhancer** from your userscript manager menu).
2. Switch to the **Import / Export** tab and choose **Merge** or **Replace**.
3. Either copy and paste the host list above into the text box, or paste the raw URL into the remote URL field to fetch [`excluded-hosts.txt`](./excluded-hosts.txt) directly.
