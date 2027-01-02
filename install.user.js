// ==UserScript==
// @name         Video Enhancer
// @namespace    https://github.com/jsoul-dev/video-enhancer
// @version      1.1.1
// @author       jsoul-dev
// @description  Auto-mute web videos, 1080p YouTube embeds, clean HTML5 controls & site exclusions.
// @license      MIT
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNTYgMjU2IiB3aWR0aD0iMjU2IiBoZWlnaHQ9IjI1NiIgcm9sZT0iaW1nIiBhcmlhLWxhYmVsbGVkYnk9InRpdGxlIj48dGl0bGUgaWQ9InRpdGxlIj5WaWRlbyBFbmhhbmNlciBkYXJrIGFwcCBpY29uPC90aXRsZT48cmVjdCB4PSIwIiB5PSIwIiB3aWR0aD0iMjU2IiBoZWlnaHQ9IjI1NiIgcng9IjU2IiBmaWxsPSIjMTExMzE3Ii8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMzUuOCAzNS44KSBzY2FsZSgwLjcyKSI+PHBhdGggZmlsbD0iI0YwQTMyRSIgZmlsbC1ydWxlPSJldmVub2RkIiBkPSJNNTYgMzYgSDE3Ni4yIEExNCAxNCAwIDAgMSAxODYuMSA0MC4xIEwyMzUuOSA4OS45IEExNCAxNCAwIDAgMSAyNDAgOTkuOCBWMTgwIEE0MCA0MCAwIDAgMSAyMDAgMjIwIEg1NiBBNDAgNDAgMCAwIDEgMTYgMTgwIFY3NiBBNDAgNDAgMCAwIDEgNTYgMzYgWiBNNzYgODIgQTExIDExIDAgMCAwIDY1IDkzIFYxNjMgQTExIDExIDAgMCAwIDg3IDE2MyBWOTMgQTExIDExIDAgMCAwIDc2IDgyIFogTTEyMyA4NS4zIEwxODUgMTIxLjEgQTggOCAwIDAgMSAxODUgMTM0LjkgTDEyMyAxNzAuNyBBOCA4IDAgMCAxIDExMSAxNjMuOCBMMTExIDkyLjIgQTggOCAwIDAgMSAxMjMgODUuMyBaIi8+PC9nPjwvc3ZnPg==
// @homepage     https://github.com/jsoul-dev/video-enhancer#readme
// @homepageURL  https://github.com/jsoul-dev/video-enhancer
// @source       https://github.com/jsoul-dev/video-enhancer.git
// @supportURL   https://github.com/jsoul-dev/video-enhancer/issues
// @match        *://*/*
// @connect      raw.githubusercontent.com
// @connect      gist.githubusercontent.com
// @connect      *
// @grant        GM_addValueChangeListener
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @grant        GM_setValue
// @grant        GM_unregisterMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @run-at       document-start
// @updateURL    https://jsoul-dev.github.io/video-enhancer/install.meta.js
// @downloadURL  https://jsoul-dev.github.io/video-enhancer/install.user.js
// ==/UserScript==

(function() {
	"use strict";
	var _GM_addValueChangeListener = (() => typeof GM_addValueChangeListener != "undefined" ? GM_addValueChangeListener : void 0)();
	var _GM_getValue = (() => typeof GM_getValue != "undefined" ? GM_getValue : void 0)();
	var _GM_registerMenuCommand = (() => typeof GM_registerMenuCommand != "undefined" ? GM_registerMenuCommand : void 0)();
	var _GM_setValue = (() => typeof GM_setValue != "undefined" ? GM_setValue : void 0)();
	var _GM_unregisterMenuCommand = (() => typeof GM_unregisterMenuCommand != "undefined" ? GM_unregisterMenuCommand : void 0)();
	var _GM_xmlhttpRequest = (() => typeof GM_xmlhttpRequest != "undefined" ? GM_xmlhttpRequest : void 0)();
	var _unsafeWindow = (() => typeof unsafeWindow != "undefined" ? unsafeWindow : void 0)();
	var APP_NAME = "Video Enhancer";
	var APP_VERSION = "1.1.1";
	var STORAGE_KEYS = { settings: "ve_settings_v1" };
	var DEFAULT_EXCLUDED_HOSTS = [];
	var DEFAULT_SETTINGS = {
		autoMute: true,
		settleMs: 1200,
		youtubeEmbedQuality: "hd1080",
		playerMode: "clean-native",
		excludedHosts: []
	};
	var SETTLE_MS_MAX = 4e3;
	var QUALITY_LADDER = [
		"highres",
		"hd2160",
		"hd1440",
		"hd1080",
		"hd720",
		"large",
		"medium",
		"small",
		"tiny"
	];
	var QUALITY_OPTIONS = [
		{
			value: "highest",
			label: "Highest available"
		},
		{
			value: "hd2160",
			label: "2160p (4K)"
		},
		{
			value: "hd1440",
			label: "1440p"
		},
		{
			value: "hd1080",
			label: "1080p"
		},
		{
			value: "hd720",
			label: "720p"
		},
		{
			value: "off",
			label: "Off (YouTube default)"
		}
	];
	var PLAYER_MODE_OPTIONS = [
		{
			value: "clean-native",
			label: "Clean native controls",
			hint: "Keeps browser controls and strips the dark bottom gradient"
		},
		{
			value: "custom",
			label: "Custom overlay player",
			hint: "Replaces native HTML5 video controls with a transparent overlay player"
		},
		{
			value: "native",
			label: "Browser native",
			hint: "Leaves native HTML5 video controls untouched"
		}
	];
	var PLAYBACK_RATES = [
		.25,
		.5,
		.75,
		1,
		1.25,
		1.5,
		1.75,
		2
	];
	var YOUTUBE_ROOT_HOSTS = new Set(["youtube.com", "youtube-nocookie.com"]);
	function isTopFrame() {
		try {
			return window.top === window.self;
		} catch {
			return false;
		}
	}
	function normalizeHost(raw) {
		let value = raw.trim().toLowerCase();
		if (!value) return null;
		value = value.replace(/^\*\./, "");
		try {
			const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`;
			value = new URL(withScheme).hostname.toLowerCase();
		} catch {
			value = value.split(/[/?#]/)[0]?.replace(/:\d+$/, "") ?? "";
		}
		value = value.replace(/^www\./, "").replace(/\.+$/, "");
		if (!value || value.length > 253) return null;
		if (!/^[a-z0-9.-]+$/.test(value) && !/^\[[0-9a-f:]+\]$/.test(value)) return null;
		if (value.includes("..") || value.startsWith(".") || value.startsWith("-")) return null;
		return value;
	}
	function parseHostList(input) {
		const tokens = input.split(/[\s,;]+/);
		const seen = new Set();
		const out = [];
		for (const token of tokens) {
			const normalized = normalizeHost(token);
			if (!normalized || seen.has(normalized)) continue;
			seen.add(normalized);
			out.push(normalized);
		}
		return out;
	}
	function isYouTubeHost(hostname) {
		const host = hostname.toLowerCase();
		for (const root of YOUTUBE_ROOT_HOSTS) if (host === root || host.endsWith(`.${root}`)) return true;
		return false;
	}
	function isYouTubeEmbedPath(pathname) {
		return pathname.toLowerCase().startsWith("/embed/");
	}
	function isYouTubeEmbedFrame() {
		return isYouTubeHost(location.hostname) && isYouTubeEmbedPath(location.pathname);
	}
	function isYouTubeRegularPage() {
		return isYouTubeHost(location.hostname) && !isYouTubeEmbedPath(location.pathname);
	}
	function getEmbedParentHost() {
		try {
			const origins = location.ancestorOrigins;
			if (origins && origins.length > 0) {
				const topOrigin = origins[origins.length - 1];
				if (topOrigin && topOrigin !== "null") return normalizeHost(topOrigin);
			}
		} catch {}
		if (document.referrer) return normalizeHost(document.referrer);
		return null;
	}
	function getCurrentSiteHost() {
		return normalizeHost(location.hostname) ?? location.hostname.toLowerCase();
	}
	function isHostExcluded(hostname, excludedHosts) {
		const target = normalizeHost(hostname);
		if (!target) return false;
		return excludedHosts.some((entry) => {
			const rule = normalizeHost(entry);
			if (!rule) return false;
			return target === rule || target.endsWith(`.${rule}`);
		});
	}
	function shouldRunMediaFeatures(excludedHosts) {
		if (isYouTubeRegularPage()) return false;
		if (isYouTubeEmbedFrame()) {
			const parentHost = getEmbedParentHost();
			if (parentHost && isHostExcluded(parentHost, excludedHosts)) return false;
			return true;
		}
		return !isHostExcluded(location.hostname, excludedHosts);
	}
	var VALID_PLAYER_MODES = new Set(PLAYER_MODE_OPTIONS.map((o) => o.value));
	var VALID_QUALITIES = new Set(QUALITY_OPTIONS.map((o) => o.value));
	var listeners = new Set();
	function normalizeExcludedHosts(raw) {
		if (!Array.isArray(raw)) return [...DEFAULT_EXCLUDED_HOSTS];
		const seen = new Set();
		const out = [];
		for (const item of raw) {
			if (typeof item !== "string") continue;
			const host = normalizeHost(item);
			if (!host || seen.has(host)) continue;
			seen.add(host);
			out.push(host);
		}
		return out;
	}
	function normalizeSettings(raw) {
		if (!raw || typeof raw !== "object") return {
			...DEFAULT_SETTINGS,
			excludedHosts: [...DEFAULT_EXCLUDED_HOSTS]
		};
		const input = raw;
		const settleRaw = Number(input.settleMs);
		const settleMs = Number.isFinite(settleRaw) ? Math.min(SETTLE_MS_MAX, Math.max(200, Math.round(settleRaw))) : DEFAULT_SETTINGS.settleMs;
		const quality = VALID_QUALITIES.has(input.youtubeEmbedQuality) ? input.youtubeEmbedQuality : DEFAULT_SETTINGS.youtubeEmbedQuality;
		const playerMode = VALID_PLAYER_MODES.has(input.playerMode) ? input.playerMode : DEFAULT_SETTINGS.playerMode;
		return {
			autoMute: typeof input.autoMute === "boolean" ? input.autoMute : DEFAULT_SETTINGS.autoMute,
			settleMs,
			youtubeEmbedQuality: quality,
			playerMode,
			excludedHosts: input.excludedHosts === void 0 ? [...DEFAULT_EXCLUDED_HOSTS] : normalizeExcludedHosts(input.excludedHosts)
		};
	}
	function readStoredSettings() {
		try {
			if (typeof _GM_getValue === "function") {
				const stored = _GM_getValue(STORAGE_KEYS.settings, null);
				if (stored != null) return normalizeSettings(stored);
			}
		} catch {}
		return normalizeSettings(null);
	}
	var currentSettings = readStoredSettings();
	function notifyListeners(next, prev) {
		for (const listener of listeners) try {
			listener(next, prev);
		} catch {}
	}
	function getSettings() {
		return currentSettings;
	}
	function updateSettings(patch) {
		const prev = currentSettings;
		const next = normalizeSettings({
			...prev,
			...patch
		});
		currentSettings = next;
		try {
			if (typeof _GM_setValue === "function") _GM_setValue(STORAGE_KEYS.settings, next);
		} catch {}
		notifyListeners(next, prev);
		return next;
	}
	function addExcludedHosts(rawInput) {
		const parsed = parseHostList(rawInput);
		if (parsed.length === 0) return {
			added: [],
			total: currentSettings.excludedHosts.length
		};
		const existing = new Set(currentSettings.excludedHosts);
		const added = [];
		for (const host of parsed) {
			if (existing.has(host)) continue;
			existing.add(host);
			added.push(host);
		}
		if (added.length > 0) updateSettings({ excludedHosts: Array.from(existing) });
		return {
			added,
			total: currentSettings.excludedHosts.length
		};
	}
	function removeExcludedHost(host) {
		const target = normalizeHost(host) ?? host.toLowerCase();
		const next = currentSettings.excludedHosts.filter((h) => h !== target);
		if (next.length === currentSettings.excludedHosts.length) return false;
		updateSettings({ excludedHosts: next });
		return true;
	}
	function toggleHostExcluded(hostname) {
		const host = normalizeHost(hostname);
		if (!host) return false;
		if (currentSettings.excludedHosts.includes(host)) {
			removeExcludedHost(host);
			return false;
		}
		addExcludedHosts(host);
		return true;
	}
	function clearExcludedHosts() {
		updateSettings({ excludedHosts: [] });
	}
	function exportConfigBundle() {
		return {
			schema: "video-enhancer-config",
			version: APP_VERSION,
			exportedAt: new Date().toISOString(),
			settings: {
				...currentSettings,
				excludedHosts: [...currentSettings.excludedHosts]
			}
		};
	}
	function exportHostsText() {
		return currentSettings.excludedHosts.join("\n");
	}
	function importConfigText(rawText, mode) {
		const trimmed = rawText.trim();
		if (!trimmed) return {
			ok: false,
			message: "Paste JSON or a list of hostnames first.",
			addedHosts: 0,
			totalHosts: currentSettings.excludedHosts.length,
			settingsUpdated: false
		};
		const beforeSet = new Set(currentSettings.excludedHosts);
		if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
			let parsed;
			try {
				parsed = JSON.parse(trimmed);
			} catch {
				return {
					ok: false,
					message: "Invalid JSON syntax. Check brackets and quotes.",
					addedHosts: 0,
					totalHosts: currentSettings.excludedHosts.length,
					settingsUpdated: false
				};
			}
			if (Array.isArray(parsed)) {
				const hosts = normalizeExcludedHosts(parsed);
				if (hosts.length === 0) return {
					ok: false,
					message: "JSON array contained no valid hostnames.",
					addedHosts: 0,
					totalHosts: currentSettings.excludedHosts.length,
					settingsUpdated: false
				};
				const nextHosts = mode === "replace" ? hosts : Array.from(new Set([...currentSettings.excludedHosts, ...hosts]));
				const addedHosts = nextHosts.filter((h) => !beforeSet.has(h)).length;
				updateSettings({ excludedHosts: nextHosts });
				return {
					ok: true,
					message: mode === "replace" ? `Replaced excluded hosts with ${nextHosts.length} host${nextHosts.length === 1 ? "" : "s"}.` : `Imported ${addedHosts} new host${addedHosts === 1 ? "" : "s"} (${nextHosts.length} total).`,
					addedHosts,
					totalHosts: nextHosts.length,
					settingsUpdated: false
				};
			}
			if (parsed && typeof parsed === "object") {
				const obj = parsed;
				const rawSettings = obj.settings && typeof obj.settings === "object" ? obj.settings : obj;
				if (!("autoMute" in rawSettings || "settleMs" in rawSettings || "youtubeEmbedQuality" in rawSettings || "playerMode" in rawSettings || "excludedHosts" in rawSettings)) return {
					ok: false,
					message: "JSON object does not contain Video Enhancer settings or excludedHosts.",
					addedHosts: 0,
					totalHosts: currentSettings.excludedHosts.length,
					settingsUpdated: false
				};
				const incoming = normalizeSettings(rawSettings);
				const nextHosts = mode === "replace" ? incoming.excludedHosts : Array.from(new Set([...currentSettings.excludedHosts, ...incoming.excludedHosts]));
				const addedHosts = nextHosts.filter((h) => !beforeSet.has(h)).length;
				updateSettings({
					...incoming,
					excludedHosts: nextHosts
				});
				return {
					ok: true,
					message: mode === "replace" ? `Imported settings and replaced list with ${nextHosts.length} host${nextHosts.length === 1 ? "" : "s"}.` : `Imported settings and merged ${addedHosts} new host${addedHosts === 1 ? "" : "s"} (${nextHosts.length} total).`,
					addedHosts,
					totalHosts: nextHosts.length,
					settingsUpdated: true
				};
			}
		}
		const hosts = parseHostList(trimmed);
		if (hosts.length === 0) return {
			ok: false,
			message: "No valid hostnames or URLs found.",
			addedHosts: 0,
			totalHosts: currentSettings.excludedHosts.length,
			settingsUpdated: false
		};
		const nextHosts = mode === "replace" ? hosts : Array.from(new Set([...currentSettings.excludedHosts, ...hosts]));
		const addedHosts = nextHosts.filter((h) => !beforeSet.has(h)).length;
		updateSettings({ excludedHosts: nextHosts });
		return {
			ok: true,
			message: mode === "replace" ? `Replaced excluded hosts with ${nextHosts.length} host${nextHosts.length === 1 ? "" : "s"}.` : `Merged ${addedHosts} new host${addedHosts === 1 ? "" : "s"} (${nextHosts.length} total).`,
			addedHosts,
			totalHosts: nextHosts.length,
			settingsUpdated: false
		};
	}
	function subscribeSettings(listener) {
		listeners.add(listener);
		return () => listeners.delete(listener);
	}
	function initCrossTabSync() {
		if (typeof _GM_addValueChangeListener !== "function") return;
		try {
			_GM_addValueChangeListener(STORAGE_KEYS.settings, (_key, _oldVal, newVal, remote) => {
				if (!remote) return;
				const prev = currentSettings;
				const next = normalizeSettings(newVal);
				currentSettings = next;
				notifyListeners(next, prev);
			});
		} catch {}
	}
	var active$2 = false;
	var observer$2 = null;
	var enforcing = new WeakSet();
	var releaseTimers = new WeakMap();
	var observedShadows = new WeakSet();
	function getYouTubePlayer() {
		if (!isYouTubeEmbedFrame()) return null;
		const pageDoc = _unsafeWindow?.document ?? document;
		return pageDoc.getElementById("movie_player") ?? pageDoc.querySelector(".html5-video-player");
	}
	function muteVideo(video) {
		if (!video.defaultMuted) video.defaultMuted = true;
		if (!video.muted) video.muted = true;
		if (isYouTubeEmbedFrame()) {
			const ytPlayer = getYouTubePlayer();
			try {
				if (ytPlayer && typeof ytPlayer.mute === "function" && !ytPlayer.isMuted?.()) ytPlayer.mute();
			} catch {}
		}
	}
	function releaseVideoForUser(video) {
		const timer = releaseTimers.get(video);
		if (timer) window.clearTimeout(timer);
		releaseTimers.delete(video);
		enforcing.delete(video);
	}
	function startEnforcing(video) {
		if (!active$2) return;
		const existing = releaseTimers.get(video);
		if (existing) window.clearTimeout(existing);
		releaseTimers.delete(video);
		enforcing.add(video);
		muteVideo(video);
	}
	function keepMuted(video) {
		if (!active$2 || !enforcing.has(video)) return;
		muteVideo(video);
	}
	function scheduleRelease(video) {
		if (!active$2 || !enforcing.has(video) || releaseTimers.has(video)) return;
		const settleMs = getSettings().settleMs;
		const timer = window.setTimeout(() => {
			enforcing.delete(video);
			releaseTimers.delete(video);
		}, settleMs);
		releaseTimers.set(video, timer);
	}
	function watchShadowRoot(shadow) {
		if (observedShadows.has(shadow)) return;
		observedShadows.add(shadow);
		observer$2?.observe(shadow, {
			childList: true,
			subtree: true
		});
	}
	function sweepRoot(root) {
		if (!active$2) return;
		if (root instanceof HTMLVideoElement) {
			if (!enforcing.has(root) && !releaseTimers.has(root)) startEnforcing(root);
			else keepMuted(root);
			return;
		}
		root.querySelectorAll("video").forEach((video) => {
			if (!enforcing.has(video) && !releaseTimers.has(video)) startEnforcing(video);
			else keepMuted(video);
		});
		root.querySelectorAll("*").forEach((el) => {
			if (el.shadowRoot && el.getAttribute("data-ve-shadow") !== "1") {
				watchShadowRoot(el.shadowRoot);
				sweepRoot(el.shadowRoot);
			}
		});
	}
	function onLoadStart(event) {
		if (event.target instanceof HTMLVideoElement) startEnforcing(event.target);
	}
	function onKeepMutedEvent(event) {
		if (event.target instanceof HTMLVideoElement) keepMuted(event.target);
	}
	function onPlaying(event) {
		if (!(event.target instanceof HTMLVideoElement)) return;
		keepMuted(event.target);
		scheduleRelease(event.target);
	}
	function onUserUnmuteIntent(event) {
		if (!active$2 || !event.isTrusted) return;
		if (event instanceof KeyboardEvent) {
			if (event.key.toLowerCase() !== "m") return;
			document.querySelectorAll("video").forEach((v) => releaseVideoForUser(v));
			return;
		}
		const target = event.target;
		if (!(target instanceof Element)) return;
		if (isYouTubeEmbedFrame() && target.closest(".ytp-mute-button, .ytp-volume-panel")) document.querySelectorAll("video").forEach((v) => releaseVideoForUser(v));
	}
	function onDomReady$1() {
		if (active$2) sweepRoot(document);
	}
	function startAutoMute() {
		if (active$2) return;
		active$2 = true;
		observer$2 = new MutationObserver((mutations) => {
			if (!active$2) return;
			for (const mutation of mutations) mutation.addedNodes.forEach((node) => {
				if (!(node instanceof Element)) return;
				if (node.getAttribute("data-ve-shadow") === "1") return;
				if (node instanceof HTMLVideoElement) startEnforcing(node);
				else {
					if (node.shadowRoot) watchShadowRoot(node.shadowRoot);
					sweepRoot(node);
				}
			});
		});
		if (document.documentElement) {
			observer$2.observe(document.documentElement, {
				childList: true,
				subtree: true
			});
			sweepRoot(document);
		}
		document.addEventListener("DOMContentLoaded", onDomReady$1);
		window.addEventListener("load", onDomReady$1);
		document.addEventListener("loadstart", onLoadStart, true);
		document.addEventListener("play", onKeepMutedEvent, true);
		document.addEventListener("volumechange", onKeepMutedEvent, true);
		document.addEventListener("timeupdate", onKeepMutedEvent, true);
		document.addEventListener("playing", onPlaying, true);
		document.addEventListener("keydown", onUserUnmuteIntent, true);
		document.addEventListener("pointerdown", onUserUnmuteIntent, true);
	}
	function stopAutoMute() {
		if (!active$2) return;
		active$2 = false;
		observer$2?.disconnect();
		observer$2 = null;
		document.removeEventListener("DOMContentLoaded", onDomReady$1);
		window.removeEventListener("load", onDomReady$1);
		document.removeEventListener("loadstart", onLoadStart, true);
		document.removeEventListener("play", onKeepMutedEvent, true);
		document.removeEventListener("volumechange", onKeepMutedEvent, true);
		document.removeEventListener("timeupdate", onKeepMutedEvent, true);
		document.removeEventListener("playing", onPlaying, true);
		document.removeEventListener("keydown", onUserUnmuteIntent, true);
		document.removeEventListener("pointerdown", onUserUnmuteIntent, true);
		document.querySelectorAll("video").forEach((v) => releaseVideoForUser(v));
	}
	var player_default = ":host{pointer-events:none;z-index:2;color:#f2f4f8;-webkit-user-select:none;user-select:none;font-family:Segoe UI,system-ui,-apple-system,sans-serif;display:block;position:absolute;inset:0}*,:before,:after{box-sizing:border-box}button,input[type=range]{cursor:pointer}button:disabled{cursor:not-allowed;opacity:.45}.ve-root{position:absolute;inset:0;container-type:inline-size}.ve-surface{pointer-events:auto;cursor:pointer;position:absolute;inset:0}.ve-dock{pointer-events:auto;background:0 0;border:0;border-radius:0;flex-direction:column;gap:5px;padding:4px 6px;transition:opacity .18s,transform .18s;display:flex;position:absolute;bottom:8px;left:10px;right:10px}.ve-progress-track,.ve-controls-row{filter:drop-shadow(0 1px 2px #000000e0)drop-shadow(0 0 4px #00000073)}.ve-root[data-idle=\"1\"] .ve-dock{opacity:0;pointer-events:none;transform:translateY(6px)}.ve-root[data-idle=\"1\"] .ve-surface{cursor:none}.ve-progress-wrap{cursor:pointer;touch-action:none;align-items:center;height:14px;display:flex;position:relative}.ve-progress-wrap:focus-visible{outline-offset:2px;border-radius:4px;outline:2px solid #f0a32e}.ve-progress-track{background:#fff3;border-radius:999px;width:100%;height:4px;transition:height .12s;position:relative;overflow:visible}.ve-progress-wrap:hover .ve-progress-track,.ve-progress-wrap:focus-visible .ve-progress-track,.ve-progress-wrap[data-scrubbing=\"1\"] .ve-progress-track{height:6px}.ve-progress-buffered{pointer-events:none;background:#ffffff57;border-radius:999px;width:0%;position:absolute;top:0;bottom:0;left:0}.ve-progress-played{pointer-events:none;background:#f0a32e;border-radius:999px;width:0%;position:absolute;top:0;bottom:0;left:0}.ve-progress-thumb{pointer-events:none;background:#f2f4f8;border:2px solid #f0a32e;border-radius:50%;width:12px;height:12px;transition:transform .12s;position:absolute;top:50%;left:0%;transform:translate(-50%,-50%)scale(0)}.ve-progress-wrap:hover .ve-progress-thumb,.ve-progress-wrap:focus-visible .ve-progress-thumb,.ve-progress-wrap[data-scrubbing=\"1\"] .ve-progress-thumb{transform:translate(-50%,-50%)scale(1)}.ve-progress-tip{color:#f2f4f8;font-variant-numeric:tabular-nums;white-space:nowrap;opacity:0;pointer-events:none;background:#111317;border:1px solid #2d313b;border-radius:4px;padding:2px 6px;font-size:11px;line-height:1.3;transition:opacity .1s;position:absolute;bottom:18px;left:0;transform:translate(-50%)}.ve-progress-tip[data-visible=\"1\"]{opacity:1}.ve-controls-row{justify-content:space-between;align-items:center;gap:8px;min-height:30px;display:flex}.ve-group{align-items:center;gap:4px;min-width:0;display:flex}.ve-btn{appearance:none;color:#f2f4f8;background:0 0;border:1px solid #0000;border-radius:6px;justify-content:center;align-items:center;gap:4px;min-width:30px;height:30px;padding:0 6px;font-size:12px;font-weight:600;line-height:1;transition:background-color .12s,border-color .12s,color .12s;display:inline-flex}.ve-btn:hover{background:#11131773}.ve-btn:active{background:#111317a6}.ve-btn:focus-visible{outline-offset:1px;outline:2px solid #f0a32e}.ve-btn[aria-pressed=true]{color:#f0a32e;background:#f0a32e24;border-color:#f0a32e73}.ve-volume-wrap{align-items:center;gap:6px;display:inline-flex}.ve-volume-slider{appearance:none;background:#ffffff3d;border-radius:999px;outline:none;width:68px;height:4px}.ve-volume-slider::-webkit-slider-thumb{appearance:none;background:#f2f4f8;border:2px solid #f0a32e;border-radius:50%;width:12px;height:12px}.ve-volume-slider::-moz-range-thumb{background:#f2f4f8;border:2px solid #f0a32e;border-radius:50%;width:12px;height:12px}.ve-volume-slider:focus-visible{outline-offset:3px;outline:2px solid #f0a32e}.ve-time{font-variant-numeric:tabular-nums;color:#e6eaf2;white-space:nowrap;margin-left:6px;font-size:12px}.ve-time-current{color:#fff}.ve-speed-wrap{position:relative}.ve-speed-menu{z-index:4;background:#14161a;border:1px solid #2d313b;border-radius:8px;flex-direction:column;gap:2px;min-width:84px;padding:4px;display:none;position:absolute;bottom:calc(100% + 8px);right:0}.ve-speed-menu[data-open=\"1\"]{display:flex}.ve-speed-option{appearance:none;color:#d7dce6;text-align:left;font-variant-numeric:tabular-nums;background:0 0;border:0;border-radius:5px;padding:6px 10px;font-size:12px;font-weight:500}.ve-speed-option:hover{color:#fff;background:#ffffff1a}.ve-speed-option[aria-checked=true]{color:#f0a32e;background:#f0a32e2e;font-weight:700}.ve-speed-option:focus-visible{outline-offset:-1px;outline:2px solid #f0a32e}@container (width<=420px){.ve-dock{padding:5px 7px 6px;bottom:6px;left:6px;right:6px}.ve-volume-slider{display:none}.ve-time{margin-left:2px;font-size:11px}.ve-controls-row{gap:4px}.ve-group{gap:2px}.ve-btn{min-width:28px;height:28px;padding:0 4px}}@container (width<=310px){.ve-time{display:none}}@media (prefers-reduced-motion:reduce){.ve-dock,.ve-progress-track,.ve-progress-thumb,.ve-progress-tip,.ve-btn{transition:none}}";
	var SVG_NS = "http://www.w3.org/2000/svg";
	function h(tag, attrs = {}, ...children) {
		const el = document.createElement(tag);
		for (const [key, value] of Object.entries(attrs)) {
			if (value == null || value === false) continue;
			if (key === "class") el.className = String(value);
			else if (key === "style" && typeof value === "object") for (const [prop, val] of Object.entries(value)) {
				if (val === void 0) continue;
				if (prop.startsWith("--")) el.style.setProperty(prop, val);
				else el.style[prop] = val;
			}
			else if (key === "dataset" && typeof value === "object") Object.assign(el.dataset, value);
			else if (key.startsWith("on") && typeof value === "function") el.addEventListener(key.slice(2).toLowerCase(), value);
			else if (key === "value" && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)) el.value = String(value);
			else if (key === "checked" && el instanceof HTMLInputElement) el.checked = Boolean(value);
			else el.setAttribute(key, value === true ? "" : String(value));
		}
		const append = (child) => {
			if (Array.isArray(child)) {
				for (const item of child) append(item);
				return;
			}
			if (child == null || child === false) return;
			el.append(child instanceof Node ? child : document.createTextNode(String(child)));
		};
		for (const child of children) append(child);
		return el;
	}
	function svgIcon(name, size = 16) {
		const svg = document.createElementNS(SVG_NS, "svg");
		svg.setAttribute("viewBox", "0 0 24 24");
		svg.setAttribute("width", String(size));
		svg.setAttribute("height", String(size));
		svg.setAttribute("fill", "none");
		svg.setAttribute("stroke", "currentColor");
		svg.setAttribute("stroke-width", "2");
		svg.setAttribute("stroke-linecap", "round");
		svg.setAttribute("stroke-linejoin", "round");
		svg.setAttribute("aria-hidden", "true");
		const draw = (tag, attrs) => {
			const node = document.createElementNS(SVG_NS, tag);
			for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
			svg.append(node);
		};
		switch (name) {
			case "play":
				draw("polygon", {
					points: "6 4 20 12 6 20 6 4",
					fill: "currentColor",
					stroke: "none"
				});
				break;
			case "pause":
				draw("rect", {
					x: 6,
					y: 4,
					width: 4,
					height: 16,
					rx: 1,
					fill: "currentColor",
					stroke: "none"
				});
				draw("rect", {
					x: 14,
					y: 4,
					width: 4,
					height: 16,
					rx: 1,
					fill: "currentColor",
					stroke: "none"
				});
				break;
			case "volumeHigh":
				draw("polygon", {
					points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5",
					fill: "currentColor",
					stroke: "none"
				});
				draw("path", { d: "M15.5 8.5a5 5 0 0 1 0 7" });
				draw("path", { d: "M18.8 5.5a9 9 0 0 1 0 13" });
				break;
			case "volumeLow":
				draw("polygon", {
					points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5",
					fill: "currentColor",
					stroke: "none"
				});
				draw("path", { d: "M15.5 8.5a5 5 0 0 1 0 7" });
				break;
			case "volumeMuted":
				draw("polygon", {
					points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5",
					fill: "currentColor",
					stroke: "none"
				});
				draw("line", {
					x1: 22,
					y1: 9,
					x2: 16,
					y2: 15
				});
				draw("line", {
					x1: 16,
					y1: 9,
					x2: 22,
					y2: 15
				});
				break;
			case "fullscreen":
				draw("polyline", { points: "15 3 21 3 21 9" });
				draw("polyline", { points: "9 21 3 21 3 15" });
				draw("line", {
					x1: 21,
					y1: 3,
					x2: 14,
					y2: 10
				});
				draw("line", {
					x1: 3,
					y1: 21,
					x2: 10,
					y2: 14
				});
				break;
			case "exitFullscreen":
				draw("polyline", { points: "4 14 10 14 10 20" });
				draw("polyline", { points: "20 10 14 10 14 4" });
				draw("line", {
					x1: 14,
					y1: 10,
					x2: 21,
					y2: 3
				});
				draw("line", {
					x1: 3,
					y1: 21,
					x2: 10,
					y2: 14
				});
				break;
			case "pip":
				draw("rect", {
					x: 2,
					y: 4,
					width: 20,
					height: 15,
					rx: 2
				});
				draw("rect", {
					x: 11,
					y: 11,
					width: 8,
					height: 5,
					rx: 1,
					fill: "currentColor",
					stroke: "none"
				});
				break;
			case "loop":
				draw("polyline", { points: "17 2 21 6 17 10" });
				draw("path", { d: "M3 11v-1a4 4 0 0 1 4-4h14" });
				draw("polyline", { points: "7 22 3 18 7 14" });
				draw("path", { d: "M21 13v1a4 4 0 0 1-4 4H3" });
				break;
			case "speed":
				draw("circle", {
					cx: 12,
					cy: 12,
					r: 9
				});
				draw("path", { d: "M12 12l4-3" });
				break;
			case "close":
				draw("line", {
					x1: 18,
					y1: 6,
					x2: 6,
					y2: 18
				});
				draw("line", {
					x1: 6,
					y1: 6,
					x2: 18,
					y2: 18
				});
				break;
			case "plus":
				draw("line", {
					x1: 12,
					y1: 5,
					x2: 12,
					y2: 19
				});
				draw("line", {
					x1: 5,
					y1: 12,
					x2: 19,
					y2: 12
				});
				break;
			case "trash":
				draw("polyline", { points: "3 6 5 6 21 6" });
				draw("path", { d: "M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" });
				draw("path", { d: "M10 11v6M14 11v6" });
				draw("path", { d: "M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" });
				break;
			case "download":
				draw("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" });
				draw("polyline", { points: "7 10 12 15 17 10" });
				draw("line", {
					x1: 12,
					y1: 15,
					x2: 12,
					y2: 3
				});
				break;
			case "upload":
				draw("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" });
				draw("polyline", { points: "17 8 12 3 7 8" });
				draw("line", {
					x1: 12,
					y1: 3,
					x2: 12,
					y2: 15
				});
				break;
			case "copy":
				draw("rect", {
					x: 9,
					y: 9,
					width: 13,
					height: 13,
					rx: 2
				});
				draw("path", { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" });
				break;
			case "check":
				draw("polyline", { points: "20 6 9 17 4 12" });
				break;
			case "search":
				draw("circle", {
					cx: 11,
					cy: 11,
					r: 7
				});
				draw("line", {
					x1: 20,
					y1: 20,
					x2: 16.5,
					y2: 16.5
				});
				break;
			case "chevronDown": draw("polyline", { points: "6 9 12 15 18 9" });
		}
		return svg;
	}
	function createStyleElement(cssText) {
		const style = document.createElement("style");
		style.textContent = cssText;
		return style;
	}
	function formatTime(seconds) {
		if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
		const total = Math.floor(seconds);
		const hrs = Math.floor(total / 3600);
		const mins = Math.floor(total % 3600 / 60);
		const secs = total % 60;
		const padSecs = String(secs).padStart(2, "0");
		if (hrs > 0) return `${hrs}:${String(mins).padStart(2, "0")}:${padSecs}`;
		return `${mins}:${padSecs}`;
	}
	var THIRD_PARTY_PLAYER_SELECTOR = [
		".video-js",
		".plyr",
		".jwplayer",
		".shaka-video-container",
		".html5-video-player",
		".flowplayer",
		".mejs__container",
		"[data-plyr]"
	].join(",");
	var WRAPPER_STYLE_ID = "ve-custom-player-wrapper-css";
	var WRAPPER_BASE_CSS = `
.ve-player-wrapper {
  position: relative;
  overflow: hidden;
  background: #000;
  line-height: 0;
}
.ve-player-wrapper:fullscreen {
  width: 100vw !important;
  height: 100vh !important;
  max-width: none !important;
  max-height: none !important;
  border-radius: 0 !important;
  display: flex !important;
  align-items: center;
  justify-content: center;
  background: #000 !important;
}
.ve-player-wrapper:fullscreen > video {
  width: 100% !important;
  height: 100% !important;
  max-width: 100% !important;
  max-height: 100% !important;
  object-fit: contain !important;
}
`;
	var active$1 = false;
	var observer$1 = null;
	var wrapperStyleEl = null;
	var instances = new Map();
	function ensureWrapperStyle() {
		if (wrapperStyleEl && wrapperStyleEl.isConnected) return;
		const target = document.head || document.documentElement;
		if (!target) return;
		wrapperStyleEl = createStyleElement(WRAPPER_BASE_CSS);
		wrapperStyleEl.id = WRAPPER_STYLE_ID;
		target.append(wrapperStyleEl);
	}
	function shouldEnhanceVideo(video) {
		if (instances.has(video)) return false;
		if (!video.isConnected || !video.parentNode) return false;
		if (!video.controls && !video.hasAttribute("controls")) return false;
		if (video.closest(THIRD_PARTY_PLAYER_SELECTOR)) return false;
		if (video.closest("[data-ve-wrapper=\"1\"]")) return false;
		const rect = video.getBoundingClientRect();
		if (rect.width > 0 && rect.width < 160 || rect.height > 0 && rect.height < 90) return false;
		return true;
	}
	function createPlayerInstance(video) {
		const parent = video.parentNode;
		if (!parent) return null;
		ensureWrapperStyle();
		const computed = window.getComputedStyle(video);
		const originalStyleAttr = video.getAttribute("style");
		const wrapper = document.createElement("div");
		wrapper.className = "ve-player-wrapper";
		wrapper.dataset.veWrapper = "1";
		wrapper.tabIndex = 0;
		wrapper.style.display = computed.display === "inline" ? "inline-block" : computed.display;
		wrapper.style.width = video.style.width || (video.getAttribute("width") ? `${video.getAttribute("width")}px` : computed.width);
		wrapper.style.maxWidth = video.style.maxWidth || computed.maxWidth || "100%";
		if (video.style.height) wrapper.style.height = video.style.height;
		if (computed.margin && computed.margin !== "0px") wrapper.style.margin = computed.margin;
		if (computed.borderRadius && computed.borderRadius !== "0px") wrapper.style.borderRadius = computed.borderRadius;
		if (computed.float && computed.float !== "none") wrapper.style.cssFloat = computed.float;
		parent.insertBefore(wrapper, video);
		wrapper.append(video);
		video.controls = false;
		video.style.width = "100%";
		video.style.maxWidth = "100%";
		video.style.display = "block";
		video.style.margin = "0";
		const shadowHost = document.createElement("div");
		shadowHost.dataset.veShadow = "1";
		const shadow = shadowHost.attachShadow({ mode: "open" });
		shadow.append(createStyleElement(player_default));
		const root = h("div", {
			class: "ve-root",
			dataset: {
				playing: "0",
				idle: "0"
			}
		});
		const surface = h("div", {
			class: "ve-surface",
			onClick: () => {
				closeSpeedMenu();
				togglePlay();
			},
			onDblclick: (e) => {
				e.preventDefault();
				toggleFullscreen();
			}
		});
		const bufferedBar = h("div", { class: "ve-progress-buffered" });
		const playedBar = h("div", { class: "ve-progress-played" });
		const progressThumb = h("div", { class: "ve-progress-thumb" });
		const progressTip = h("div", {
			class: "ve-progress-tip",
			dataset: { visible: "0" }
		}, "0:00");
		const progressTrack = h("div", { class: "ve-progress-track" }, bufferedBar, playedBar, progressThumb);
		const progressWrap = h("div", {
			class: "ve-progress-wrap",
			role: "slider",
			tabindex: "0",
			"aria-label": "Seek timeline",
			"aria-valuemin": "0",
			"aria-valuemax": "100",
			"aria-valuenow": "0",
			"aria-valuetext": "0:00 of 0:00"
		}, progressTrack, progressTip);
		const playBtn = h("button", {
			type: "button",
			class: "ve-btn",
			"aria-label": "Play",
			title: "Play / Pause (K)",
			onClick: () => togglePlay()
		}, svgIcon("play", 16));
		const muteBtn = h("button", {
			type: "button",
			class: "ve-btn",
			"aria-label": "Mute",
			title: "Mute / Unmute (M)",
			onClick: () => toggleMute()
		}, svgIcon("volumeHigh", 16));
		const volumeSlider = h("input", {
			type: "range",
			class: "ve-volume-slider",
			min: "0",
			max: "1",
			step: "0.02",
			value: String(video.muted ? 0 : video.volume),
			"aria-label": "Volume",
			onInput: () => {
				const nextVol = Number(volumeSlider.value);
				releaseVideoForUser(video);
				video.volume = nextVol;
				video.muted = nextVol === 0;
				syncVolumeUi();
			}
		});
		const currentTimeSpan = h("span", { class: "ve-time-current" }, "0:00");
		const durationSpan = h("span", {}, "0:00");
		const timeReadout = h("span", { class: "ve-time" }, currentTimeSpan, " / ", durationSpan);
		const speedMenu = h("div", {
			class: "ve-speed-menu",
			role: "menu",
			"aria-label": "Playback speed",
			dataset: { open: "0" }
		});
		const speedBtn = h("button", {
			type: "button",
			class: "ve-btn",
			"aria-label": "Playback speed",
			"aria-haspopup": "menu",
			"aria-expanded": "false",
			title: "Playback speed",
			onClick: (e) => {
				e.stopPropagation();
				setSpeedMenuOpen(!(speedMenu.dataset.open === "1"));
			}
		}, "1x");
		const speedOptions = [];
		for (const rate of PLAYBACK_RATES) {
			const label = `${rate}x`;
			const opt = h("button", {
				type: "button",
				class: "ve-speed-option",
				role: "menuitemradio",
				"aria-checked": String(video.playbackRate === rate),
				onClick: (e) => {
					e.stopPropagation();
					video.playbackRate = rate;
					syncSpeedUi();
					setSpeedMenuOpen(false);
					speedBtn.focus();
				}
			}, label);
			speedOptions.push(opt);
			speedMenu.append(opt);
		}
		const speedWrap = h("div", { class: "ve-speed-wrap" }, speedBtn, speedMenu);
		const loopBtn = h("button", {
			type: "button",
			class: "ve-btn",
			"aria-label": "Loop video",
			"aria-pressed": String(video.loop),
			title: "Toggle loop (L)",
			onClick: () => {
				video.loop = !video.loop;
				loopBtn.setAttribute("aria-pressed", String(video.loop));
			}
		}, svgIcon("loop", 15));
		const rightGroup = h("div", { class: "ve-group" }, speedWrap, loopBtn);
		let pipBtn = null;
		if (document.pictureInPictureEnabled && !video.disablePictureInPicture) {
			pipBtn = h("button", {
				type: "button",
				class: "ve-btn",
				"aria-label": "Picture in Picture",
				title: "Picture in Picture",
				onClick: () => {
					togglePiP();
				}
			}, svgIcon("pip", 15));
			rightGroup.append(pipBtn);
		}
		const fullscreenBtn = h("button", {
			type: "button",
			class: "ve-btn",
			"aria-label": "Enter fullscreen",
			title: "Fullscreen (F)",
			onClick: () => toggleFullscreen()
		}, svgIcon("fullscreen", 15));
		rightGroup.append(fullscreenBtn);
		const dock = h("div", { class: "ve-dock" }, progressWrap, h("div", { class: "ve-controls-row" }, h("div", { class: "ve-group" }, playBtn, h("div", { class: "ve-volume-wrap" }, muteBtn, volumeSlider), timeReadout), rightGroup));
		root.append(surface, dock);
		shadow.append(root);
		wrapper.append(shadowHost);
		let idleTimer = 0;
		let scrubbing = false;
		let lastNonZeroVolume = video.volume > 0 ? video.volume : 1;
		function setButtonIcon(btn, icon, size = 16) {
			btn.replaceChildren(svgIcon(icon, size));
		}
		function setSpeedMenuOpen(open) {
			speedMenu.dataset.open = open ? "1" : "0";
			speedBtn.setAttribute("aria-expanded", String(open));
			if (open) clearIdleHide();
		}
		function closeSpeedMenu() {
			if (speedMenu.dataset.open === "1") setSpeedMenuOpen(false);
		}
		function clearIdleHide() {
			window.clearTimeout(idleTimer);
			idleTimer = 0;
			root.dataset.idle = "0";
		}
		function scheduleIdleHide() {
			clearIdleHide();
			if (video.paused || video.ended || scrubbing || speedMenu.dataset.open === "1") return;
			idleTimer = window.setTimeout(() => {
				if (!video.paused && !scrubbing && speedMenu.dataset.open !== "1") root.dataset.idle = "1";
			}, 2200);
		}
		function togglePlay() {
			if (video.paused || video.ended) video.play().catch(() => {});
			else video.pause();
		}
		function toggleMute() {
			releaseVideoForUser(video);
			if (video.muted || video.volume === 0) {
				video.muted = false;
				if (video.volume === 0) video.volume = lastNonZeroVolume || 1;
			} else {
				lastNonZeroVolume = video.volume > 0 ? video.volume : lastNonZeroVolume;
				video.muted = true;
			}
			syncVolumeUi();
		}
		async function togglePiP() {
			try {
				if (document.pictureInPictureElement === video) await document.exitPictureInPicture();
				else await video.requestPictureInPicture();
			} catch {}
		}
		function toggleFullscreen() {
			if (document.fullscreenElement === wrapper || document.fullscreenElement === video) document.exitFullscreen().catch(() => {});
			else wrapper.requestFullscreen().catch(() => {});
		}
		function syncPlayUi() {
			const playing = !video.paused && !video.ended;
			root.dataset.playing = playing ? "1" : "0";
			setButtonIcon(playBtn, playing ? "pause" : "play", 16);
			playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
			if (playing) scheduleIdleHide();
			else clearIdleHide();
		}
		function syncVolumeUi() {
			if (!video.muted && video.volume > 0) lastNonZeroVolume = video.volume;
			const effective = video.muted ? 0 : video.volume;
			volumeSlider.value = String(effective);
			volumeSlider.setAttribute("aria-valuetext", `${Math.round(effective * 100)}%`);
			if (effective === 0) {
				setButtonIcon(muteBtn, "volumeMuted", 16);
				muteBtn.setAttribute("aria-label", "Unmute");
			} else if (effective < .5) {
				setButtonIcon(muteBtn, "volumeLow", 16);
				muteBtn.setAttribute("aria-label", "Mute");
			} else {
				setButtonIcon(muteBtn, "volumeHigh", 16);
				muteBtn.setAttribute("aria-label", "Mute");
			}
		}
		function syncTimeUi() {
			const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
			const current = Math.min(video.currentTime || 0, duration || video.currentTime || 0);
			const pct = duration > 0 ? current / duration * 100 : 0;
			currentTimeSpan.textContent = formatTime(current);
			durationSpan.textContent = formatTime(duration);
			playedBar.style.width = `${pct}%`;
			progressThumb.style.left = `${pct}%`;
			progressWrap.setAttribute("aria-valuenow", String(Math.round(pct)));
			progressWrap.setAttribute("aria-valuetext", `${formatTime(current)} of ${formatTime(duration)}`);
			if (duration > 0 && video.buffered.length > 0) {
				const end = video.buffered.end(video.buffered.length - 1);
				bufferedBar.style.width = `${Math.min(100, end / duration * 100)}%`;
			}
		}
		function syncSpeedUi() {
			const rate = video.playbackRate || 1;
			speedBtn.textContent = `${rate}x`;
			speedOptions.forEach((opt, i) => {
				opt.setAttribute("aria-checked", String(PLAYBACK_RATES[i] === rate));
			});
		}
		function syncFullscreenUi() {
			const isFs = document.fullscreenElement === wrapper || document.fullscreenElement === video;
			setButtonIcon(fullscreenBtn, isFs ? "exitFullscreen" : "fullscreen", 15);
			fullscreenBtn.setAttribute("aria-label", isFs ? "Exit fullscreen" : "Enter fullscreen");
		}
		function fractionFromClientX(clientX) {
			const rect = progressTrack.getBoundingClientRect();
			if (rect.width <= 0) return 0;
			return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
		}
		function seekToClientX(clientX) {
			if (!Number.isFinite(video.duration) || video.duration <= 0) return;
			video.currentTime = fractionFromClientX(clientX) * video.duration;
			syncTimeUi();
		}
		function updateHoverTip(clientX) {
			const frac = fractionFromClientX(clientX);
			const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
			progressTip.textContent = formatTime(frac * duration);
			progressTip.style.left = `${frac * 100}%`;
			progressTip.dataset.visible = "1";
		}
		const onProgressPointerDown = (e) => {
			if (e.button !== 0) return;
			scrubbing = true;
			progressWrap.dataset.scrubbing = "1";
			progressWrap.setPointerCapture(e.pointerId);
			seekToClientX(e.clientX);
			updateHoverTip(e.clientX);
			clearIdleHide();
		};
		const onProgressPointerMove = (e) => {
			updateHoverTip(e.clientX);
			if (scrubbing) seekToClientX(e.clientX);
		};
		const onProgressPointerUp = (e) => {
			if (!scrubbing) return;
			scrubbing = false;
			progressWrap.dataset.scrubbing = "0";
			try {
				progressWrap.releasePointerCapture(e.pointerId);
			} catch {}
			scheduleIdleHide();
		};
		const onProgressPointerLeave = () => {
			if (!scrubbing) progressTip.dataset.visible = "0";
		};
		const onProgressKeyDown = (e) => {
			if (!Number.isFinite(video.duration) || video.duration <= 0) return;
			if (e.key === "ArrowLeft") {
				e.preventDefault();
				video.currentTime = Math.max(0, video.currentTime - 5);
			} else if (e.key === "ArrowRight") {
				e.preventDefault();
				video.currentTime = Math.min(video.duration, video.currentTime + 5);
			} else if (e.key === "Home") {
				e.preventDefault();
				video.currentTime = 0;
			} else if (e.key === "End") {
				e.preventDefault();
				video.currentTime = video.duration;
			}
		};
		const onWrapperKeyDown = (e) => {
			if (e.altKey || e.ctrlKey || e.metaKey) return;
			const key = e.key.toLowerCase();
			if (e.key === "Escape" && speedMenu.dataset.open === "1") {
				e.preventDefault();
				setSpeedMenuOpen(false);
				speedBtn.focus();
				return;
			}
			if (shadow.activeElement === volumeSlider || shadow.activeElement === progressWrap) return;
			if (key === " " || key === "k") {
				e.preventDefault();
				togglePlay();
			} else if (key === "m") {
				e.preventDefault();
				toggleMute();
			} else if (key === "f") {
				e.preventDefault();
				toggleFullscreen();
			} else if (key === "l") {
				e.preventDefault();
				video.loop = !video.loop;
				loopBtn.setAttribute("aria-pressed", String(video.loop));
			} else if (e.key === "ArrowLeft") {
				e.preventDefault();
				video.currentTime = Math.max(0, video.currentTime - 5);
			} else if (e.key === "ArrowRight" && Number.isFinite(video.duration)) {
				e.preventDefault();
				video.currentTime = Math.min(video.duration, video.currentTime + 5);
			} else if (e.key === "ArrowUp") {
				e.preventDefault();
				releaseVideoForUser(video);
				video.muted = false;
				video.volume = Math.min(1, Math.round((video.volume + .05) * 100) / 100);
				syncVolumeUi();
			} else if (e.key === "ArrowDown") {
				e.preventDefault();
				releaseVideoForUser(video);
				video.volume = Math.max(0, Math.round((video.volume - .05) * 100) / 100);
				if (video.volume === 0) video.muted = true;
				syncVolumeUi();
			} else if (/^[0-9]$/.test(key) && Number.isFinite(video.duration) && video.duration > 0) {
				e.preventDefault();
				video.currentTime = Number(key) / 10 * video.duration;
			}
		};
		const onPointerActivity = () => scheduleIdleHide();
		const onPointerLeave = () => {
			closeSpeedMenu();
			if (!video.paused && !scrubbing) root.dataset.idle = "1";
		};
		const onFocusIn = () => clearIdleHide();
		const onFocusOut = () => scheduleIdleHide();
		const onDocClick = (e) => {
			if (speedMenu.dataset.open !== "1") return;
			if (!e.composedPath().includes(speedWrap)) setSpeedMenuOpen(false);
		};
		progressWrap.addEventListener("pointerdown", onProgressPointerDown);
		progressWrap.addEventListener("pointermove", onProgressPointerMove);
		progressWrap.addEventListener("pointerup", onProgressPointerUp);
		progressWrap.addEventListener("pointercancel", onProgressPointerUp);
		progressWrap.addEventListener("pointerleave", onProgressPointerLeave);
		progressWrap.addEventListener("keydown", onProgressKeyDown);
		wrapper.addEventListener("keydown", onWrapperKeyDown);
		wrapper.addEventListener("pointermove", onPointerActivity);
		wrapper.addEventListener("pointerleave", onPointerLeave);
		wrapper.addEventListener("focusin", onFocusIn);
		wrapper.addEventListener("focusout", onFocusOut);
		document.addEventListener("click", onDocClick);
		document.addEventListener("fullscreenchange", syncFullscreenUi);
		const videoEvents = [
			["play", syncPlayUi],
			["pause", syncPlayUi],
			["ended", syncPlayUi],
			["volumechange", syncVolumeUi],
			["timeupdate", syncTimeUi],
			["progress", syncTimeUi],
			["loadedmetadata", syncTimeUi],
			["durationchange", syncTimeUi],
			["ratechange", syncSpeedUi]
		];
		for (const [evt, fn] of videoEvents) video.addEventListener(evt, fn);
		syncPlayUi();
		syncVolumeUi();
		syncTimeUi();
		syncSpeedUi();
		syncFullscreenUi();
		const destroy = () => {
			clearIdleHide();
			for (const [evt, fn] of videoEvents) video.removeEventListener(evt, fn);
			wrapper.removeEventListener("keydown", onWrapperKeyDown);
			wrapper.removeEventListener("pointermove", onPointerActivity);
			wrapper.removeEventListener("pointerleave", onPointerLeave);
			wrapper.removeEventListener("focusin", onFocusIn);
			wrapper.removeEventListener("focusout", onFocusOut);
			document.removeEventListener("click", onDocClick);
			document.removeEventListener("fullscreenchange", syncFullscreenUi);
			if (wrapper.parentNode) wrapper.parentNode.insertBefore(video, wrapper);
			wrapper.remove();
			if (originalStyleAttr === null) video.removeAttribute("style");
			else video.setAttribute("style", originalStyleAttr);
			video.controls = true;
			instances.delete(video);
		};
		const instance = {
			video,
			wrapper,
			shadowHost,
			originalStyleAttr,
			destroy
		};
		instances.set(video, instance);
		return instance;
	}
	function scan(root) {
		if (!active$1) return;
		if (root instanceof HTMLVideoElement) {
			if (shouldEnhanceVideo(root)) createPlayerInstance(root);
			return;
		}
		root.querySelectorAll("video").forEach((video) => {
			if (shouldEnhanceVideo(video)) createPlayerInstance(video);
		});
	}
	function onDomReady() {
		if (active$1) scan(document);
	}
	function startCustomPlayer() {
		if (active$1 || isYouTubeEmbedFrame()) return;
		active$1 = true;
		observer$1 = new MutationObserver((mutations) => {
			if (!active$1) return;
			for (const mutation of mutations) {
				if (mutation.type === "attributes" && mutation.target instanceof HTMLVideoElement) {
					if (shouldEnhanceVideo(mutation.target)) createPlayerInstance(mutation.target);
					continue;
				}
				mutation.addedNodes.forEach((node) => {
					if (!(node instanceof Element)) return;
					if (node.getAttribute("data-ve-shadow") === "1" || node.getAttribute("data-ve-wrapper") === "1") return;
					scan(node);
				});
			}
		});
		if (document.documentElement) {
			observer$1.observe(document.documentElement, {
				childList: true,
				subtree: true,
				attributes: true,
				attributeFilter: ["controls"]
			});
			if (document.readyState !== "loading") scan(document);
		}
		document.addEventListener("DOMContentLoaded", onDomReady);
		window.addEventListener("load", onDomReady);
	}
	function stopCustomPlayer() {
		if (!active$1) return;
		active$1 = false;
		observer$1?.disconnect();
		observer$1 = null;
		document.removeEventListener("DOMContentLoaded", onDomReady);
		window.removeEventListener("load", onDomReady);
		for (const instance of Array.from(instances.values())) instance.destroy();
		instances.clear();
		wrapperStyleEl?.remove();
		wrapperStyleEl = null;
	}
	var native_fix_default = "video[controls]::-webkit-media-controls-enclosure{box-shadow:none!important;background:0 0!important}video[controls]::-webkit-media-controls-panel{box-shadow:none!important;background:0 0!important}";
	var STYLE_ID = "ve-native-player-fix";
	var styleEl = null;
	function mountStyle() {
		if (styleEl && styleEl.isConnected) return;
		const target = document.head || document.documentElement;
		if (!target) return;
		styleEl = createStyleElement(native_fix_default);
		styleEl.id = STYLE_ID;
		target.append(styleEl);
	}
	function startNativePlayerFix() {
		if (isYouTubeEmbedFrame()) return;
		if (document.head || document.documentElement) mountStyle();
		else document.addEventListener("DOMContentLoaded", mountStyle, { once: true });
	}
	function stopNativePlayerFix() {
		styleEl?.remove();
		styleEl = null;
	}
	var active = false;
	var observer = null;
	var pollTimer = 0;
	var appliedVideoKey = "";
	var retryCount = 0;
	var MAX_RETRIES_PER_VIDEO = 12;
	var hookedPlayers = new WeakSet();
	function getEmbedPlayer() {
		const pageDoc = _unsafeWindow?.document ?? document;
		return pageDoc.getElementById("movie_player") ?? pageDoc.querySelector(".html5-video-player");
	}
	function pickBestQuality(available, target) {
		if (target === "off") return null;
		const playable = available.filter((q) => q && q !== "auto");
		if (playable.length === 0) return null;
		if (target === "highest") {
			for (const rung of QUALITY_LADDER) if (playable.includes(rung)) return rung;
			return playable[0] ?? null;
		}
		const targetIdx = QUALITY_LADDER.indexOf(target);
		if (targetIdx === -1) return playable[0] ?? null;
		for (let i = targetIdx; i < QUALITY_LADDER.length; i += 1) {
			const candidate = QUALITY_LADDER[i];
			if (playable.includes(candidate)) return candidate;
		}
		return playable[0] ?? null;
	}
	function getCurrentVideoKey(player) {
		try {
			const id = player.getVideoData?.()?.video_id;
			if (id) return id;
		} catch {}
		return location.pathname;
	}
	function applyQuality() {
		if (!active) return;
		const target = getSettings().youtubeEmbedQuality;
		if (target === "off") return;
		const player = getEmbedPlayer();
		if (!player || typeof player.getAvailableQualityLevels !== "function") return;
		if (!hookedPlayers.has(player) && typeof player.addEventListener === "function") {
			hookedPlayers.add(player);
			try {
				player.addEventListener("onStateChange", () => {
					window.setTimeout(applyQuality, 150);
				});
			} catch {}
		}
		const videoKey = `${getCurrentVideoKey(player)}:${target}`;
		if (videoKey !== appliedVideoKey) {
			appliedVideoKey = videoKey;
			retryCount = 0;
		}
		if (retryCount >= MAX_RETRIES_PER_VIDEO) return;
		let available = [];
		try {
			available = player.getAvailableQualityLevels();
		} catch {
			return;
		}
		const chosen = pickBestQuality(available, target);
		if (!chosen) return;
		try {
			if (player.getPlaybackQuality?.() === chosen) {
				retryCount = MAX_RETRIES_PER_VIDEO;
				return;
			}
			if (typeof player.setPlaybackQualityRange === "function") player.setPlaybackQualityRange(chosen, chosen);
			if (typeof player.setPlaybackQuality === "function") player.setPlaybackQuality(chosen);
			retryCount += 1;
		} catch {}
	}
	function onVideoEvent() {
		if (active) applyQuality();
	}
	function resetQualityAttempt() {
		appliedVideoKey = "";
		retryCount = 0;
		if (active) applyQuality();
	}
	function startYouTubeEmbedQuality() {
		if (active || !isYouTubeEmbedFrame()) return;
		active = true;
		appliedVideoKey = "";
		retryCount = 0;
		observer = new MutationObserver(() => applyQuality());
		if (document.documentElement) observer.observe(document.documentElement, {
			childList: true,
			subtree: true
		});
		document.addEventListener("loadedmetadata", onVideoEvent, true);
		document.addEventListener("loadeddata", onVideoEvent, true);
		document.addEventListener("playing", onVideoEvent, true);
		window.addEventListener("load", onVideoEvent);
		let ticks = 0;
		pollTimer = window.setInterval(() => {
			if (!active) return;
			applyQuality();
			ticks += 1;
			if (ticks >= 25 || retryCount >= MAX_RETRIES_PER_VIDEO) {
				window.clearInterval(pollTimer);
				pollTimer = 0;
			}
		}, 400);
		applyQuality();
	}
	function stopYouTubeEmbedQuality() {
		if (!active) return;
		active = false;
		observer?.disconnect();
		observer = null;
		if (pollTimer) {
			window.clearInterval(pollTimer);
			pollTimer = 0;
		}
		document.removeEventListener("loadedmetadata", onVideoEvent, true);
		document.removeEventListener("loadeddata", onVideoEvent, true);
		document.removeEventListener("playing", onVideoEvent, true);
		window.removeEventListener("load", onVideoEvent);
	}
	var modal_default = ":host{all:initial;color:#f2f4f8;font-family:Segoe UI,system-ui,-apple-system,sans-serif}*,:before,:after{box-sizing:border-box}button,select,label[for],label.ve-toggle,label.ve-radio-option,label.ve-mode-choice,input[type=checkbox],input[type=radio],input[type=range]{cursor:pointer}button:disabled{cursor:not-allowed;opacity:.45}.ve-backdrop{z-index:2147483646;background:#07080ab8;justify-content:center;align-items:center;padding:16px;display:flex;position:fixed;inset:0}.ve-dialog{background:#111317;border:1px solid #2d313b;border-radius:10px;flex-direction:column;width:100%;max-width:560px;max-height:min(92vh,840px);display:flex;overflow:hidden;box-shadow:0 20px 56px #0000008c}.ve-header{border-bottom:1px solid #232730;flex-shrink:0;justify-content:space-between;align-items:center;gap:12px;padding:16px 20px 12px;display:flex}.ve-title-wrap{align-items:baseline;gap:10px;min-width:0;display:flex}.ve-title{color:#f2f4f8;letter-spacing:-.01em;margin:0;font-size:16px;font-weight:700}.ve-version{color:#a8b0bf;font-variant-numeric:tabular-nums;font-size:12px}.ve-icon-btn{appearance:none;color:#d7dce6;background:#181b21;border:1px solid #2d313b;border-radius:7px;justify-content:center;align-items:center;width:36px;height:36px;transition:background-color .12s,border-color .12s,color .12s;display:inline-flex}.ve-icon-btn:hover{color:#fff;background:#232833}.ve-icon-btn:active{background:#2b303d}.ve-icon-btn:focus-visible{outline-offset:2px;outline:2px solid #f0a32e}.ve-site-bar{background:#16191f;border-bottom:1px solid #232730;flex-wrap:wrap;flex-shrink:0;justify-content:space-between;align-items:center;gap:12px;padding:11px 20px;display:flex}.ve-site-meta{flex-direction:column;gap:2px;min-width:0;display:flex}.ve-site-host{color:#f2f4f8;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:600;overflow:hidden}.ve-site-status{color:#a8b0bf;font-size:12px}.ve-tabs{background:#111317;border-bottom:1px solid #232730;flex-wrap:wrap;flex-shrink:0;gap:4px;padding:8px 20px 0;display:flex}.ve-tab{appearance:none;color:#a8b0bf;white-space:nowrap;background:0 0;border:0;border-bottom:2px solid #0000;padding:8px 10px 10px;font-size:13px;font-weight:600;transition:color .12s,border-color .12s}.ve-tab:hover{color:#f2f4f8}.ve-tab[aria-selected=true]{color:#f0a32e;border-bottom-color:#f0a32e}.ve-tab:focus-visible{outline-offset:-2px;border-radius:4px 4px 0 0;outline:2px solid #f0a32e}.ve-body{flex-direction:column;gap:16px;padding:18px 20px 20px;display:flex;overflow:hidden auto}@supports not selector(::-webkit-scrollbar){.ve-body,.ve-host-list,.ve-textarea{scrollbar-width:thin;scrollbar-color:#ffffff38 transparent}}.ve-body::-webkit-scrollbar{width:6px;height:6px}.ve-host-list::-webkit-scrollbar{width:6px;height:6px}.ve-textarea::-webkit-scrollbar{width:6px;height:6px}.ve-body::-webkit-scrollbar-track{background:0 0}.ve-host-list::-webkit-scrollbar-track{background:0 0}.ve-textarea::-webkit-scrollbar-track{background:0 0}.ve-body::-webkit-scrollbar-button{width:0;height:0;display:none}.ve-host-list::-webkit-scrollbar-button{width:0;height:0;display:none}.ve-textarea::-webkit-scrollbar-button{width:0;height:0;display:none}.ve-body::-webkit-scrollbar-thumb{background:#fff3;border-radius:999px}.ve-host-list::-webkit-scrollbar-thumb{background:#fff3;border-radius:999px}.ve-textarea::-webkit-scrollbar-thumb{background:#fff3;border-radius:999px}.ve-body::-webkit-scrollbar-thumb:hover{background:#ffffff5c}.ve-host-list::-webkit-scrollbar-thumb:hover{background:#ffffff5c}.ve-textarea::-webkit-scrollbar-thumb:hover{background:#ffffff5c}.ve-body::-webkit-scrollbar-thumb:active{background:#ffffff7a}.ve-host-list::-webkit-scrollbar-thumb:active{background:#ffffff7a}.ve-textarea::-webkit-scrollbar-thumb:active{background:#ffffff7a}.ve-body::-webkit-scrollbar-corner{background:0 0}.ve-host-list::-webkit-scrollbar-corner{background:0 0}.ve-textarea::-webkit-scrollbar-corner{background:0 0}.ve-panel{flex-direction:column;gap:16px;display:flex}.ve-panel[hidden]{display:none}.ve-field{flex-direction:column;gap:6px;display:flex}.ve-row-setting{background:#16191f;border:1px solid #232730;border-radius:8px;justify-content:space-between;align-items:center;gap:16px;padding:12px 14px;display:flex}.ve-setting-copy{flex-direction:column;gap:3px;display:flex}.ve-label{color:#f2f4f8;font-size:13px;font-weight:600}.ve-sublabel{color:#c4cbd8;font-size:12px;font-weight:600}.ve-section{border-top:1px solid #232730;flex-direction:column;gap:14px;padding-top:16px;display:flex}.ve-hint{color:#a8b0bf;font-size:12px;line-height:1.45}.ve-toggle{flex-shrink:0;justify-content:center;align-items:center;width:44px;min-height:44px;display:inline-flex;position:relative}.ve-toggle input{opacity:0;margin:0;position:absolute;inset:0}.ve-toggle-track{background:#2b303c;border:1px solid #3c4252;border-radius:999px;width:42px;height:24px;transition:background-color .14s,border-color .14s;position:relative}.ve-toggle-track:after{content:\"\";background:#f2f4f8;border-radius:50%;width:18px;height:18px;transition:transform .14s;position:absolute;top:2px;left:2px}.ve-toggle input:checked+.ve-toggle-track{background:#f0a32e;border-color:#f0a32e}.ve-toggle input:checked+.ve-toggle-track:after{background:#111317;transform:translate(18px)}.ve-toggle input:focus-visible+.ve-toggle-track{outline-offset:2px;outline:2px solid #f0a32e}.ve-select,.ve-input,.ve-textarea{color:#f2f4f8;background:#181b21;border:1px solid #2d313b;border-radius:7px;width:100%;padding:9px 11px;font-family:inherit;font-size:13px;transition:border-color .12s}.ve-select:hover,.ve-input:hover,.ve-textarea:hover{border-color:#414858}.ve-select:focus-visible,.ve-input:focus-visible,.ve-textarea:focus-visible{outline-offset:1px;border-color:#f0a32e;outline:2px solid #f0a32e}.ve-select-wrap{position:relative}.ve-select-trigger{appearance:none;text-align:left;justify-content:space-between;align-items:center;gap:10px;display:flex}.ve-select-trigger[aria-expanded=true]{border-color:#f0a32e}.ve-select-value{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}.ve-select-icon{color:#a8b0bf;flex-shrink:0;transition:color .12s,transform .14s;display:inline-flex}.ve-select-trigger:hover .ve-select-icon,.ve-select-trigger[aria-expanded=true] .ve-select-icon{color:#f2f4f8}.ve-select-trigger[aria-expanded=true] .ve-select-icon{transform:rotate(180deg)}.ve-select-menu{z-index:10;background:#181b21;border:1px solid #353b48;border-radius:8px;flex-direction:column;gap:2px;padding:4px;display:flex;position:absolute;top:calc(100% + 6px);left:0;right:0;box-shadow:0 12px 32px #0000008c}.ve-select-menu[hidden]{display:none}.ve-select-option{appearance:none;color:#d7dce6;text-align:left;background:0 0;border:0;border-radius:6px;justify-content:space-between;align-items:center;gap:8px;width:100%;padding:8px 10px;font-family:inherit;font-size:13px;line-height:1.3;transition:background-color .1s,color .1s;display:flex}.ve-select-option:hover{color:#f2f4f8;background:#232833}.ve-select-option:focus-visible{outline-offset:-2px;color:#f2f4f8;background:#232833;outline:2px solid #f0a32e}.ve-select-option[aria-selected=true]{color:#f0a32e;background:#f0a32e24;font-weight:600}.ve-select-option[aria-selected=true]:hover,.ve-select-option[aria-selected=true]:focus-visible{color:#f0a32e;background:#f0a32e38}.ve-select-check{flex-shrink:0;display:inline-flex}.ve-textarea{resize:none;height:108px;font-family:ui-monospace,Cascadia Code,Consolas,monospace;font-size:12px;line-height:1.5}.ve-range-row{align-items:center;gap:12px;display:flex}.ve-range{accent-color:#f0a32e;flex:1}.ve-range-val{text-align:right;color:#f2f4f8;font-variant-numeric:tabular-nums;min-width:58px;font-size:12px;font-weight:600}.ve-radio-group{flex-direction:column;gap:8px;display:flex}.ve-radio-option{background:#16191f;border:1px solid #232730;border-radius:8px;align-items:center;gap:12px;padding:10px 14px;transition:border-color .12s,background-color .12s;display:flex}.ve-radio-option:hover{border-color:#3a404f}.ve-radio-option[data-selected=\"1\"]{background:#f0a32e14;border-color:#f0a32e}.ve-radio-option input{accent-color:#f0a32e;flex-shrink:0;margin:0}.ve-btn{appearance:none;color:#f2f4f8;white-space:nowrap;background:#1b1f27;border:1px solid #2d313b;border-radius:7px;justify-content:center;align-items:center;gap:6px;min-height:36px;padding:8px 13px;font-family:inherit;font-size:13px;font-weight:600;transition:background-color .12s,border-color .12s,color .12s;display:inline-flex}.ve-btn:hover{background:#252a35;border-color:#3f4656}.ve-btn:active{background:#2e3442}.ve-btn:focus-visible{outline-offset:2px;outline:2px solid #f0a32e}.ve-btn-primary{color:#111317;background:#f0a32e;border-color:#f0a32e}.ve-btn-primary:hover{background:#f6b249;border-color:#f6b249}.ve-btn-primary:active{background:#de9220}.ve-btn-danger{color:#fca5a5;border-color:#f8717159}.ve-btn-danger:hover{background:#f8717124;border-color:#f871718c}.ve-inline-form{gap:8px;display:flex}.ve-inline-form .ve-input{flex:1;min-width:0}.ve-search-wrap{align-items:center;display:flex;position:relative}.ve-search-icon{color:#a8b0bf;pointer-events:none;display:inline-flex;position:absolute;left:10px}.ve-search-wrap .ve-input{padding-left:34px}.ve-host-list{background:#14171c;border:1px solid #232730;border-radius:8px;max-height:240px;margin:0;padding:0;list-style:none;overflow:hidden auto}.ve-host-item{border-bottom:1px solid #20242d;justify-content:space-between;align-items:center;gap:10px;padding:9px 12px;display:flex}.ve-host-item:last-child{border-bottom:0}.ve-host-name{color:#f2f4f8;word-break:break-all;font-size:13px;font-weight:600}.ve-host-sub{color:#a8b0bf;font-size:11px}.ve-empty{text-align:center;color:#a8b0bf;border:1px dashed #2d313b;border-radius:8px;padding:20px 14px;font-size:13px}.ve-list-footer{flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;display:flex}.ve-action-row{flex-wrap:wrap;gap:8px;display:flex}.ve-paste-actions{margin-top:4px}.ve-dropzone{background:#15181e;border:1px dashed #3a404f;border-radius:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding:14px;transition:border-color .12s,background-color .12s;display:flex}.ve-dropzone[data-drag=\"1\"]{background:#f0a32e14;border-color:#f0a32e}.ve-mode-row{flex-wrap:wrap;gap:18px;padding-top:2px;display:flex}.ve-mode-choice{color:#d7dce6;align-items:center;gap:8px;font-size:13px;display:inline-flex}.ve-mode-choice input{accent-color:#f0a32e;flex-shrink:0;margin:0}.ve-status{color:#f2f4f8;background:#181b21;border:1px solid #2d313b;border-radius:7px;align-items:center;gap:8px;padding:10px 12px;font-size:13px;line-height:1.4;display:flex}.ve-status[data-kind=ok]{color:#bbf7d0;background:#4ade801a;border-color:#4ade8073}.ve-status[data-kind=error]{color:#fecaca;background:#f871711f;border-color:#f8717180}.ve-toast{z-index:2147483647;color:#f2f4f8;background:#14161a;border:1px solid #2d313b;border-radius:8px;max-width:min(360px,100vw - 36px);padding:10px 14px;font-size:13px;font-weight:500;position:fixed;bottom:18px;right:18px;box-shadow:0 10px 28px #00000073}.ve-footer{color:#a8b0bf;border-top:1px solid #232730;flex-wrap:wrap;flex-shrink:0;justify-content:space-between;align-items:center;gap:10px;padding:10px 20px 14px;font-size:12px;display:flex}.ve-kbd{color:#f2f4f8;background:#181b21;border:1px solid #353b48;border-radius:4px;padding:1px 5px;font-family:ui-monospace,Consolas,monospace;font-size:11px;display:inline-block}@media (width<=480px){.ve-backdrop{padding:8px}.ve-header,.ve-site-bar,.ve-tabs,.ve-body,.ve-footer{padding-left:14px;padding-right:14px}.ve-tab{align-items:center;min-height:44px;padding:8px 8px 10px;font-size:12px;display:inline-flex}.ve-inline-form{flex-direction:column}.ve-btn,.ve-icon-btn{min-height:44px}.ve-icon-btn{width:44px}}@media (prefers-reduced-motion:reduce){.ve-icon-btn,.ve-tab,.ve-toggle-track,.ve-toggle-track:after,.ve-select-icon,.ve-select-option,.ve-btn,.ve-dropzone{transition:none}}";
	var RAW_FILE_HOSTS = new Set(["raw.githubusercontent.com", "gist.githubusercontent.com"]);
	function isRemoteConfigUrl(raw) {
		const trimmed = raw.trim();
		if (!/^https?:\/\/\S+$/i.test(trimmed)) return false;
		try {
			const parsed = new URL(trimmed);
			const path = parsed.pathname.toLowerCase();
			if (path.endsWith(".txt") || path.endsWith(".json")) return true;
			return RAW_FILE_HOSTS.has(parsed.hostname.toLowerCase());
		} catch {
			return false;
		}
	}
	function fetchRemoteText(rawUrl) {
		const trimmed = rawUrl.trim();
		let parsed;
		try {
			parsed = new URL(trimmed);
		} catch {
			return Promise.reject(new Error("Enter a valid http:// or https:// URL."));
		}
		if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return Promise.reject(new Error("Only http:// and https:// URLs are supported."));
		if (typeof _GM_xmlhttpRequest === "function") return new Promise((resolve, reject) => {
			_GM_xmlhttpRequest({
				method: "GET",
				url: parsed.href,
				timeout: 15e3,
				onload: (res) => {
					if (res.status >= 200 && res.status < 300) resolve(res.responseText ?? "");
					else reject(new Error(`Server returned HTTP ${res.status}.`));
				},
				onerror: () => reject(new Error("Network request failed. Check the URL or connection.")),
				ontimeout: () => reject(new Error("Request timed out after 15 seconds."))
			});
		});
		return fetch(parsed.href).then(async (res) => {
			if (!res.ok) throw new Error(`Server returned HTTP ${res.status}.`);
			return res.text();
		});
	}
	var hostEl = null;
	var toastEl = null;
	var hideTimer = 0;
	function showToast(message, durationMs = 2600) {
		if (!document.body && !document.documentElement) return;
		if (!hostEl || !hostEl.isConnected) {
			hostEl = document.createElement("div");
			hostEl.dataset.veShadow = "1";
			const shadow = hostEl.attachShadow({ mode: "open" });
			shadow.append(createStyleElement(modal_default));
			toastEl = h("div", {
				class: "ve-toast",
				role: "status",
				"aria-live": "polite"
			});
			shadow.append(toastEl);
			(document.body || document.documentElement).append(hostEl);
		}
		if (toastEl) toastEl.textContent = message;
		window.clearTimeout(hideTimer);
		hideTimer = window.setTimeout(() => {
			hostEl?.remove();
			hostEl = null;
			toastEl = null;
		}, durationMs);
	}
	var modalHost = null;
	var activeTab = "playback";
	var hostFilter = "";
	var importMode = "merge";
	var previousFocus = null;
	var renderBodyFn = null;
	var keydownHandler = null;
	function downloadTextFile(filename, content, mime) {
		const blob = new Blob([content], { type: mime });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = filename;
		document.body.append(link);
		link.click();
		link.remove();
		window.setTimeout(() => URL.revokeObjectURL(url), 1e3);
	}
	async function copyToClipboard(text) {
		try {
			await navigator.clipboard.writeText(text);
			return true;
		} catch {
			const area = document.createElement("textarea");
			area.value = text;
			area.style.position = "fixed";
			area.style.opacity = "0";
			document.body.append(area);
			area.select();
			const ok = document.execCommand("copy");
			area.remove();
			return ok;
		}
	}
	function isModalOpen() {
		return Boolean(modalHost && modalHost.isConnected);
	}
	function closeSettingsModal() {
		if (keydownHandler) {
			document.removeEventListener("keydown", keydownHandler, true);
			keydownHandler = null;
		}
		modalHost?.remove();
		modalHost = null;
		renderBodyFn = null;
		if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
		previousFocus = null;
	}
	function refreshSettingsModal() {
		renderBodyFn?.();
	}
	function openSettingsModal(initialTab) {
		if (initialTab) activeTab = initialTab;
		if (isModalOpen()) {
			refreshSettingsModal();
			return;
		}
		previousFocus = document.activeElement;
		modalHost = document.createElement("div");
		modalHost.dataset.veShadow = "1";
		const shadow = modalHost.attachShadow({ mode: "open" });
		shadow.append(createStyleElement(modal_default));
		let closeOpenDropdown = null;
		const backdrop = h("div", {
			class: "ve-backdrop",
			onClick: (e) => {
				if (e.target === backdrop) {
					closeSettingsModal();
					return;
				}
				if (closeOpenDropdown && !(e.target instanceof Element && e.target.closest(".ve-select-wrap"))) closeOpenDropdown(false);
			}
		});
		const dialog = h("div", {
			class: "ve-dialog",
			role: "dialog",
			"aria-modal": "true",
			"aria-labelledby": "ve-modal-title"
		});
		const closeBtn = h("button", {
			type: "button",
			class: "ve-icon-btn",
			"aria-label": "Close settings",
			onClick: () => closeSettingsModal()
		}, svgIcon("close", 16));
		const header = h("div", { class: "ve-header" }, h("div", { class: "ve-title-wrap" }, h("h2", {
			id: "ve-modal-title",
			class: "ve-title"
		}, APP_NAME), h("span", { class: "ve-version" }, `v${APP_VERSION}`)), closeBtn);
		const siteBar = h("div", { class: "ve-site-bar" });
		const tabsBar = h("div", {
			class: "ve-tabs",
			role: "tablist",
			"aria-label": "Settings sections"
		});
		const body = h("div", { class: "ve-body" });
		const footer = h("div", { class: "ve-footer" }, h("span", {}, "Shortcut: ", h("kbd", { class: "ve-kbd" }, "Alt+Shift+V")), h("span", {}, "Changes save and sync across open tabs"));
		dialog.append(header, siteBar, tabsBar, body, footer);
		backdrop.append(dialog);
		shadow.append(backdrop);
		let importDraft = "";
		let importUrlDraft = "";
		let importLoading = false;
		let importStatus = null;
		let hostFeedback = "";
		function renderSiteBar() {
			const settings = getSettings();
			const currentHost = getCurrentSiteHost();
			const isYtMain = isYouTubeRegularPage();
			const excluded = isHostExcluded(currentHost, settings.excludedHosts);
			const statusText = isYtMain ? "Normal YouTube browsing is always untouched" : excluded ? "Excluded: auto-mute and player changes are off here" : "Active on this site";
			const siteNodes = [h("div", { class: "ve-site-meta" }, h("span", { class: "ve-site-host" }, currentHost || location.hostname), h("span", { class: "ve-site-status" }, statusText))];
			if (!isYtMain) siteNodes.push(h("button", {
				type: "button",
				class: excluded ? "ve-btn ve-btn-primary" : "ve-btn",
				onClick: () => {
					showToast(toggleHostExcluded(currentHost) ? `Excluded ${currentHost}` : `Re-enabled ${currentHost}`);
					renderAll();
				}
			}, excluded ? "Re-enable this site" : "Exclude this site"));
			siteBar.replaceChildren(...siteNodes);
		}
		function renderTabs() {
			const tabs = [
				{
					id: "playback",
					label: "Playback"
				},
				{
					id: "hosts",
					label: `Excluded hosts (${getSettings().excludedHosts.length})`
				},
				{
					id: "transfer",
					label: "Import / Export"
				}
			];
			tabsBar.replaceChildren(...tabs.map((tab, index) => h("button", {
				type: "button",
				class: "ve-tab",
				role: "tab",
				id: `ve-tab-${tab.id}`,
				tabindex: activeTab === tab.id ? "0" : "-1",
				"aria-selected": String(activeTab === tab.id),
				"aria-controls": `ve-panel-${tab.id}`,
				onClick: () => {
					activeTab = tab.id;
					renderTabs();
					renderPanels();
				},
				onKeydown: (e) => {
					let nextIndex = index;
					if (e.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
					else if (e.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
					else if (e.key === "Home") nextIndex = 0;
					else if (e.key === "End") nextIndex = tabs.length - 1;
					else return;
					e.preventDefault();
					activeTab = tabs[nextIndex].id;
					renderTabs();
					renderPanels();
					const nextBtn = shadow.getElementById(`ve-tab-${activeTab}`);
					if (nextBtn instanceof HTMLElement) nextBtn.focus();
				}
			}, tab.label)));
		}
		function buildPlaybackPanel() {
			const settings = getSettings();
			const settleValueLabel = h("span", { class: "ve-range-val" }, `${settings.settleMs} ms`);
			const settleInput = h("input", {
				id: "ve-settle-range",
				type: "range",
				class: "ve-range",
				min: String(200),
				max: String(SETTLE_MS_MAX),
				step: "100",
				value: String(settings.settleMs),
				onInput: () => {
					settleValueLabel.textContent = `${settleInput.value} ms`;
				},
				onChange: () => {
					updateSettings({ settleMs: Number(settleInput.value) });
				}
			});
			const selectedQualityIndex = Math.max(0, QUALITY_OPTIONS.findIndex((opt) => opt.value === settings.youtubeEmbedQuality));
			const qualityTrigger = h("button", {
				id: "ve-yt-quality",
				type: "button",
				class: "ve-select ve-select-trigger",
				"aria-haspopup": "listbox",
				"aria-expanded": "false",
				"aria-controls": "ve-yt-quality-menu"
			}, h("span", { class: "ve-select-value" }, QUALITY_OPTIONS[selectedQualityIndex].label), h("span", { class: "ve-select-icon" }, svgIcon("chevronDown", 15)));
			let optionButtons = [];
			const closeQualityMenu = (restoreFocus = false) => {
				qualityMenu.hidden = true;
				qualityTrigger.setAttribute("aria-expanded", "false");
				if (closeOpenDropdown === closeQualityMenu) closeOpenDropdown = null;
				if (restoreFocus && qualityTrigger.isConnected) qualityTrigger.focus();
			};
			const openQualityMenu = (focusIndex = selectedQualityIndex) => {
				qualityMenu.hidden = false;
				qualityTrigger.setAttribute("aria-expanded", "true");
				closeOpenDropdown = closeQualityMenu;
				qualityMenu.scrollIntoView({ block: "nearest" });
				optionButtons[focusIndex]?.focus();
			};
			const selectQuality = (value) => {
				closeQualityMenu(false);
				if (value !== settings.youtubeEmbedQuality) updateSettings({ youtubeEmbedQuality: value });
				const nextTrigger = shadow.getElementById("ve-yt-quality");
				if (nextTrigger instanceof HTMLElement) nextTrigger.focus();
			};
			optionButtons = QUALITY_OPTIONS.map((opt, idx) => {
				const isSelected = settings.youtubeEmbedQuality === opt.value;
				return h("button", {
					type: "button",
					class: "ve-select-option",
					role: "option",
					"aria-selected": String(isSelected),
					dataset: { value: opt.value },
					onClick: () => selectQuality(opt.value),
					onKeydown: (e) => {
						if (e.key === "ArrowDown") {
							e.preventDefault();
							optionButtons[(idx + 1) % optionButtons.length]?.focus();
						} else if (e.key === "ArrowUp") {
							e.preventDefault();
							optionButtons[(idx - 1 + optionButtons.length) % optionButtons.length]?.focus();
						} else if (e.key === "Home") {
							e.preventDefault();
							optionButtons[0]?.focus();
						} else if (e.key === "End") {
							e.preventDefault();
							optionButtons[optionButtons.length - 1]?.focus();
						} else if (e.key === "Tab") closeQualityMenu(false);
					}
				}, h("span", {}, opt.label), isSelected ? h("span", { class: "ve-select-check" }, svgIcon("check", 14)) : null);
			});
			const qualityMenu = h("div", {
				id: "ve-yt-quality-menu",
				class: "ve-select-menu",
				role: "listbox",
				"aria-labelledby": "ve-yt-quality-label",
				hidden: true
			}, ...optionButtons);
			qualityTrigger.addEventListener("click", () => {
				if (qualityMenu.hidden) openQualityMenu();
				else closeQualityMenu(false);
			});
			qualityTrigger.addEventListener("keydown", (e) => {
				if (e.key === "ArrowDown" || e.key === "ArrowUp") {
					e.preventDefault();
					openQualityMenu(selectedQualityIndex);
				}
			});
			return h("div", {
				id: "ve-panel-playback",
				class: "ve-panel",
				role: "tabpanel",
				"aria-labelledby": "ve-tab-playback",
				hidden: activeTab !== "playback"
			}, h("div", { class: "ve-row-setting" }, h("div", { class: "ve-setting-copy" }, h("label", {
				class: "ve-label",
				for: "ve-auto-mute"
			}, "Auto-mute videos on load"), h("span", { class: "ve-hint" }, "Mutes HTML5 videos and YouTube embeds on start, then releases volume control after the settle window.")), h("label", { class: "ve-toggle" }, h("input", {
				id: "ve-auto-mute",
				type: "checkbox",
				checked: settings.autoMute,
				onChange: (e) => {
					updateSettings({ autoMute: e.target.checked });
				}
			}), h("span", { class: "ve-toggle-track" }))), h("div", { class: "ve-field" }, h("label", {
				class: "ve-label",
				for: "ve-settle-range"
			}, "Mute settle window"), h("div", { class: "ve-range-row" }, settleInput, settleValueLabel), h("span", { class: "ve-hint" }, "How long mute stays enforced after playback begins before handing volume back to you.")), h("div", { class: "ve-field" }, h("label", {
				id: "ve-yt-quality-label",
				class: "ve-label",
				for: "ve-yt-quality"
			}, "YouTube embed default quality"), h("div", { class: "ve-select-wrap" }, qualityTrigger, qualityMenu), h("span", { class: "ve-hint" }, "Applies to YouTube embeds only. Normal youtube.com pages keep their own settings.")), h("div", { class: "ve-field" }, h("span", { class: "ve-label" }, "Direct HTML5 video player"), h("div", {
				class: "ve-radio-group",
				role: "radiogroup",
				"aria-label": "Direct HTML5 video player"
			}, ...PLAYER_MODE_OPTIONS.map((opt) => h("label", {
				class: "ve-radio-option",
				dataset: { selected: settings.playerMode === opt.value ? "1" : "0" }
			}, h("input", {
				type: "radio",
				name: "ve-player-mode",
				value: opt.value,
				checked: settings.playerMode === opt.value,
				onChange: () => {
					updateSettings({ playerMode: opt.value });
					renderPanels();
				}
			}), h("span", { class: "ve-setting-copy" }, h("span", { class: "ve-label" }, opt.label), h("span", { class: "ve-hint" }, opt.hint)))))));
		}
		function buildHostsPanel() {
			const settings = getSettings();
			const currentHost = getCurrentSiteHost();
			const addInput = h("input", {
				id: "ve-host-input",
				type: "text",
				class: "ve-input",
				placeholder: "example.com or https://www.example.com/page"
			});
			const submitAdd = () => {
				const value = addInput.value.trim();
				if (!value) {
					hostFeedback = "Enter a domain or paste a URL to exclude.";
					renderPanels();
					return;
				}
				const { added } = addExcludedHosts(value);
				if (added.length === 0) hostFeedback = "No new valid hostnames found (it may already be in the list).";
				else {
					hostFeedback = `Added ${added.join(", ")}.`;
					addInput.value = "";
				}
				renderAll();
			};
			const listContainer = h("div");
			const renderHostList = () => {
				const liveSettings = getSettings();
				const query = hostFilter.trim().toLowerCase();
				const filtered = query ? liveSettings.excludedHosts.filter((host) => host.includes(query)) : liveSettings.excludedHosts;
				if (filtered.length > 0) listContainer.replaceChildren(h("ul", { class: "ve-host-list" }, ...filtered.map((host) => h("li", { class: "ve-host-item" }, h("div", { class: "ve-setting-copy" }, h("span", { class: "ve-host-name" }, host), h("span", { class: "ve-host-sub" }, `Matches ${host} and *.${host}`)), h("button", {
					type: "button",
					class: "ve-btn ve-btn-danger",
					"aria-label": `Remove ${host}`,
					onClick: () => {
						removeExcludedHost(host);
						hostFeedback = `Removed ${host}.`;
						renderAll();
					}
				}, svgIcon("trash", 14), "Remove")))));
				else listContainer.replaceChildren(h("div", { class: "ve-empty" }, liveSettings.excludedHosts.length === 0 ? "No excluded hosts yet. Add a domain above to leave a site untouched." : `No excluded hosts match "${hostFilter.trim()}".`));
			};
			renderHostList();
			const searchInput = h("input", {
				id: "ve-host-search",
				type: "search",
				class: "ve-input",
				value: hostFilter,
				placeholder: "Filter excluded hosts",
				onInput: () => {
					hostFilter = searchInput.value;
					renderHostList();
				}
			});
			const canQuickAddCurrent = !isYouTubeRegularPage() && Boolean(currentHost) && !isHostExcluded(currentHost, settings.excludedHosts);
			return h("div", {
				id: "ve-panel-hosts",
				class: "ve-panel",
				role: "tabpanel",
				"aria-labelledby": "ve-tab-hosts",
				hidden: activeTab !== "hosts"
			}, h("form", {
				class: "ve-field",
				onSubmit: (e) => {
					e.preventDefault();
					submitAdd();
				}
			}, h("label", {
				class: "ve-label",
				for: "ve-host-input"
			}, "Add excluded host or URL"), h("div", { class: "ve-inline-form" }, addInput, h("button", {
				type: "submit",
				class: "ve-btn ve-btn-primary"
			}, svgIcon("plus", 15), "Add")), h("span", { class: "ve-hint" }, "Paste full URLs or multiple domains separated by spaces or commas. Subdomains match automatically.")), hostFeedback ? h("div", {
				class: "ve-status",
				role: "status"
			}, hostFeedback) : null, h("div", { class: "ve-field" }, h("label", {
				class: "ve-label",
				for: "ve-host-search"
			}, "Search list"), h("div", { class: "ve-search-wrap" }, h("span", { class: "ve-search-icon" }, svgIcon("search", 15)), searchInput)), listContainer, h("div", { class: "ve-list-footer" }, canQuickAddCurrent ? h("button", {
				type: "button",
				class: "ve-btn",
				onClick: () => {
					addExcludedHosts(currentHost);
					hostFeedback = `Added ${currentHost}.`;
					renderAll();
				}
			}, svgIcon("plus", 14), `Exclude ${currentHost}`) : h("span", { class: "ve-hint" }, `${settings.excludedHosts.length} excluded host(s)`), h("button", {
				type: "button",
				class: "ve-btn",
				disabled: settings.excludedHosts.length === 0,
				onClick: () => {
					clearExcludedHosts();
					hostFeedback = "Cleared all excluded hosts.";
					renderAll();
				}
			}, "Clear all")));
		}
		function buildTransferPanel() {
			const runRemoteImport = async (rawUrl, clearUrlInput) => {
				const targetUrl = rawUrl.trim();
				if (!targetUrl) {
					importStatus = {
						kind: "error",
						text: "Enter a .txt or .json URL to fetch."
					};
					renderPanels();
					return;
				}
				importLoading = true;
				importStatus = null;
				renderPanels();
				try {
					const result = importConfigText(await fetchRemoteText(targetUrl), importMode);
					importStatus = {
						kind: result.ok ? "ok" : "error",
						text: result.message
					};
					if (result.ok) {
						if (clearUrlInput) importUrlDraft = "";
						else importDraft = "";
					}
				} catch (err) {
					importStatus = {
						kind: "error",
						text: err instanceof Error ? err.message : "Could not fetch remote file."
					};
				} finally {
					importLoading = false;
					renderAll();
				}
			};
			const urlInput = h("input", {
				id: "ve-import-url",
				type: "url",
				class: "ve-input",
				value: importUrlDraft,
				disabled: importLoading,
				placeholder: "https://raw.githubusercontent.com/.../excluded-hosts.txt",
				onInput: () => {
					importUrlDraft = urlInput.value;
				}
			});
			const fileInput = h("input", {
				type: "file",
				accept: ".json,.txt,application/json,text/plain",
				style: { display: "none" },
				onChange: async () => {
					const file = fileInput.files?.[0];
					if (!file) return;
					const text = await file.text();
					importDraft = text;
					const result = importConfigText(text, importMode);
					importStatus = {
						kind: result.ok ? "ok" : "error",
						text: result.message
					};
					renderAll();
				}
			});
			const textarea = h("textarea", {
				id: "ve-import-text",
				class: "ve-textarea",
				disabled: importLoading,
				placeholder: "Paste Video Enhancer JSON, one domain per line, or a raw .txt/.json URL...",
				value: importDraft,
				onInput: () => {
					importDraft = textarea.value;
				}
			});
			const dropzone = h("div", {
				class: "ve-dropzone",
				dataset: { drag: "0" },
				onDragover: (e) => {
					e.preventDefault();
					dropzone.dataset.drag = "1";
				},
				onDragleave: () => {
					dropzone.dataset.drag = "0";
				},
				onDrop: async (e) => {
					e.preventDefault();
					dropzone.dataset.drag = "0";
					const file = e.dataTransfer?.files?.[0];
					if (!file) return;
					const text = await file.text();
					importDraft = text;
					const result = importConfigText(text, importMode);
					importStatus = {
						kind: result.ok ? "ok" : "error",
						text: result.message
					};
					renderAll();
				}
			}, h("div", { class: "ve-setting-copy" }, h("span", { class: "ve-label" }, "Drop a .json or .txt file here"), h("span", { class: "ve-hint" }, "Accepts full config exports or plain newline host lists.")), h("button", {
				type: "button",
				class: "ve-btn",
				onClick: () => fileInput.click()
			}, svgIcon("upload", 15), "Choose file"), fileInput);
			const today = new Date().toISOString().slice(0, 10);
			return h("div", {
				id: "ve-panel-transfer",
				class: "ve-panel",
				role: "tabpanel",
				"aria-labelledby": "ve-tab-transfer",
				hidden: activeTab !== "transfer"
			}, h("div", { class: "ve-field" }, h("span", { class: "ve-label" }, "Export configuration"), h("div", { class: "ve-action-row" }, h("button", {
				type: "button",
				class: "ve-btn ve-btn-primary",
				onClick: () => {
					const payload = JSON.stringify(exportConfigBundle(), null, 2);
					downloadTextFile(`video-enhancer-${today}.json`, payload, "application/json");
					importStatus = {
						kind: "ok",
						text: `Downloaded video-enhancer-${today}.json.`
					};
					renderPanels();
				}
			}, svgIcon("download", 15), "Download JSON"), h("button", {
				type: "button",
				class: "ve-btn",
				onClick: async () => {
					const ok = await copyToClipboard(JSON.stringify(exportConfigBundle(), null, 2));
					importStatus = {
						kind: ok ? "ok" : "error",
						text: ok ? "Copied full JSON configuration to clipboard." : "Clipboard access failed."
					};
					renderPanels();
				}
			}, svgIcon("copy", 15), "Copy JSON"), h("button", {
				type: "button",
				class: "ve-btn",
				onClick: async () => {
					const ok = await copyToClipboard(exportHostsText());
					importStatus = {
						kind: ok ? "ok" : "error",
						text: ok ? `Copied ${getSettings().excludedHosts.length} excluded host(s) as plain text.` : "Clipboard access failed."
					};
					renderPanels();
				}
			}, svgIcon("copy", 15), "Copy host list"))), h("div", { class: "ve-section" }, h("div", { class: "ve-field" }, h("span", { class: "ve-label" }, "Import hosts or full JSON"), h("div", { class: "ve-mode-row" }, h("label", { class: "ve-mode-choice" }, h("input", {
				type: "radio",
				name: "ve-import-mode",
				value: "merge",
				checked: importMode === "merge",
				onChange: () => {
					importMode = "merge";
				}
			}), "Merge with existing hosts"), h("label", { class: "ve-mode-choice" }, h("input", {
				type: "radio",
				name: "ve-import-mode",
				value: "replace",
				checked: importMode === "replace",
				onChange: () => {
					importMode = "replace";
				}
			}), "Replace existing hosts"))), h("form", {
				class: "ve-field",
				onSubmit: (e) => {
					e.preventDefault();
					runRemoteImport(importUrlDraft, true);
				}
			}, h("label", {
				class: "ve-sublabel",
				for: "ve-import-url"
			}, "Import from URL"), h("div", { class: "ve-inline-form" }, urlInput, h("button", {
				type: "submit",
				class: "ve-btn ve-btn-primary",
				disabled: importLoading
			}, svgIcon("download", 15), importLoading ? "Fetching..." : "Fetch & import"))), dropzone, h("div", { class: "ve-field" }, h("label", {
				class: "ve-sublabel",
				for: "ve-import-text"
			}, "Or paste data directly"), textarea, h("div", { class: "ve-action-row ve-paste-actions" }, h("button", {
				type: "button",
				class: "ve-btn ve-btn-primary",
				disabled: importLoading,
				onClick: () => {
					if (isRemoteConfigUrl(importDraft)) {
						runRemoteImport(importDraft, false);
						return;
					}
					const result = importConfigText(importDraft, importMode);
					importStatus = {
						kind: result.ok ? "ok" : "error",
						text: result.message
					};
					if (result.ok) importDraft = "";
					renderAll();
				}
			}, svgIcon("check", 15), importLoading ? "Fetching..." : "Import now")))), importStatus ? h("div", {
				class: "ve-status",
				role: "status",
				dataset: { kind: importStatus.kind }
			}, svgIcon(importStatus.kind === "ok" ? "check" : "close", 14), h("span", {}, importStatus.kind === "error" ? `Error: ${importStatus.text}` : importStatus.text)) : null);
		}
		function renderPanels() {
			closeOpenDropdown = null;
			body.replaceChildren(buildPlaybackPanel(), buildHostsPanel(), buildTransferPanel());
		}
		function renderAll() {
			renderSiteBar();
			renderTabs();
			renderPanels();
		}
		renderBodyFn = renderAll;
		renderAll();
		(document.body || document.documentElement).append(modalHost);
		keydownHandler = (e) => {
			if (e.key === "Escape") {
				e.preventDefault();
				e.stopPropagation();
				if (closeOpenDropdown) {
					closeOpenDropdown(true);
					return;
				}
				closeSettingsModal();
				return;
			}
			if (e.key === "Tab") {
				const focusables = Array.from(dialog.querySelectorAll("button:not([disabled]), input:not([disabled]):not([type=\"file\"]), select:not([disabled]), textarea:not([disabled]), [tabindex=\"0\"]")).filter((el) => !el.closest("[hidden]") && el.offsetParent !== null);
				if (focusables.length === 0) return;
				const first = focusables[0];
				const last = focusables[focusables.length - 1];
				const current = shadow.activeElement;
				if (e.shiftKey) {
					if (current === first || !dialog.contains(current)) {
						e.preventDefault();
						last.focus();
					}
				} else if (current === last || !dialog.contains(current)) {
					e.preventDefault();
					first.focus();
				}
			}
		};
		document.addEventListener("keydown", keydownHandler, true);
		closeBtn.focus();
	}
	var registeredIds = [];
	var shortcutBound = false;
	function isTypingTarget(target) {
		if (!(target instanceof Element)) return false;
		if (target.closest("input, textarea, select, [contenteditable=\"true\"]")) return true;
		return false;
	}
	function clearMenuCommands() {
		if (typeof _GM_unregisterMenuCommand !== "function") {
			registeredIds.length = 0;
			return;
		}
		while (registeredIds.length > 0) {
			const id = registeredIds.pop();
			if (id !== void 0) try {
				_GM_unregisterMenuCommand(id);
			} catch {}
		}
	}
	function registerCommand(label, callback) {
		if (typeof _GM_registerMenuCommand !== "function") return;
		try {
			const id = _GM_registerMenuCommand(label, callback);
			if (id !== void 0 && id !== null) registeredIds.push(id);
		} catch {}
	}
	function refreshMenuCommands() {
		if (!isTopFrame()) return;
		clearMenuCommands();
		const settings = getSettings();
		const host = getCurrentSiteHost();
		registerCommand("Open Settings (Alt+Shift+V)", () => openSettingsModal());
		if (!isYouTubeRegularPage() && host) registerCommand(isHostExcluded(host, settings.excludedHosts) ? `Re-enable on ${host}` : `Exclude ${host}`, () => {
			showToast(toggleHostExcluded(host) ? `Excluded ${host}` : `Re-enabled ${host}`);
			refreshMenuCommands();
		});
		const modeOrder = [
			"custom",
			"clean-native",
			"native"
		];
		registerCommand(`HTML5 Player: ${(PLAYER_MODE_OPTIONS.find((opt) => opt.value === settings.playerMode) ?? PLAYER_MODE_OPTIONS[0]).label}`, () => {
			const idx = modeOrder.indexOf(settings.playerMode);
			const next = modeOrder[(idx + 1) % modeOrder.length];
			updateSettings({ playerMode: next });
			showToast(`HTML5 Player: ${PLAYER_MODE_OPTIONS.find((opt) => opt.value === next)?.label ?? next}`);
			refreshMenuCommands();
		});
	}
	function initShortcutsAndMenu() {
		if (!isTopFrame()) return;
		refreshMenuCommands();
		if (shortcutBound) return;
		shortcutBound = true;
		document.addEventListener("keydown", (e) => {
			if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey) return;
			if (e.key.toLowerCase() !== "v") return;
			if (isTypingTarget(e.target)) return;
			e.preventDefault();
			if (isModalOpen()) closeSettingsModal();
			else openSettingsModal();
		}, true);
	}
	function syncFeatures(settings, prev) {
		if (!shouldRunMediaFeatures(settings.excludedHosts)) {
			stopAutoMute();
			stopYouTubeEmbedQuality();
			stopCustomPlayer();
			stopNativePlayerFix();
			return;
		}
		if (settings.autoMute) startAutoMute();
		else stopAutoMute();
		if (isYouTubeEmbedFrame()) {
			if (settings.youtubeEmbedQuality !== "off") {
				startYouTubeEmbedQuality();
				if (prev && prev.youtubeEmbedQuality !== settings.youtubeEmbedQuality) resetQualityAttempt();
			} else stopYouTubeEmbedQuality();
			stopCustomPlayer();
			stopNativePlayerFix();
			return;
		}
		if (settings.playerMode === "custom") {
			stopNativePlayerFix();
			startCustomPlayer();
		} else if (settings.playerMode === "clean-native") {
			stopCustomPlayer();
			startNativePlayerFix();
		} else {
			stopCustomPlayer();
			stopNativePlayerFix();
		}
	}
	initCrossTabSync();
	subscribeSettings((next, prev) => {
		syncFeatures(next, prev);
		if (isTopFrame()) {
			refreshMenuCommands();
			refreshSettingsModal();
		}
	});
	if (isTopFrame()) initShortcutsAndMenu();
	syncFeatures(getSettings());
})();
