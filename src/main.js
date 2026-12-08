// The entire Snaply integration. Everything else in this repo is a pretend checkout for it to
// capture.

import { Snaply, SnaplyError } from "@snaplyagent/sdk";

/**
 * Replace with your own key from the Snaply console (Products → your product → API key).
 *
 * It is not a secret. It identifies the workspace, ships in your public JavaScript where anyone
 * can read it, and the server checks it against your product's allowed domains — so a copy lifted
 * from this page is useless anywhere else. Committing it is fine.
 */
const SnaplyKey = "snap_live_REPLACE_WITH_YOUR_KEY";

const $ = (id) => document.getElementById(id);
const say = (message) => ($("status").textContent = message);

// A SnaplyError carries `code` and `status`; any other Error is just a message.
const describe = (error) =>
  error instanceof SnaplyError ? `${error.code} (${error.status}): ${error.message}` : error.message;

// 1. Attach callbacks BEFORE init, so nothing that arrives early is missed. All are optional.
Snaply.on({
  onRequestShown: () => say("Support asked to see your screen…"),
  onAllowed: () => say("Screenshot shared ✓"),
  onDenied: () => say("You declined the request."),
  onExpired: () => say("The request expired."),
  onError: (error) => say(`Snaply error: ${describe(error)}`),
  onLiveView: (active) => say(active ? "Support is watching this page live." : "Live view ended."),
  onRemoteControl: (active) => say(active ? "Support is controlling this page." : "Control ended."),
  onLiveEnded: () => say("Live session ended."),
  // `count` is the same number `Snaply.messagesUnread` returns at any moment.
  onMessagesUnread: (count) => ($("unread").textContent = count ? `(${count})` : ""),
});

// Is support watching or driving this page right now? Hold back what you would rather not show.
const supportIsHere = () => Snaply.isLiveViewActive || Snaply.isRemoteControlActive;

// 2. The support code: read it out, or show your own.
$("show-code").addEventListener("click", () => Snaply.showSupportCode());

// 3. Name the person when they sign in; forget them on sign-out.
$("sign-in").addEventListener("click", () =>
  Snaply.identify({
    id: "usr_20481",
    name: "Maya Kowalski",
    phone: "+14155550142",
    // Lowercase hex HMAC-SHA256 of `id + "." + phone`, made on YOUR server with the workspace's
    // server key. The key never goes into the app. Leave it out and the identity is unverified.
    identitySignature: undefined,
  }).then(() => say("Signed in as Maya."), (error) => say(describe(error))),
);
$("sign-out").addEventListener("click", () =>
  Snaply.reset().then(() => say("Signed out."), (error) => say(describe(error))),
);

// 4. Change the language while running.
$("language").addEventListener("change", (event) =>
  Snaply.setLanguage(event.target.value).catch((error) => say(describe(error))),
);

// 5. Messages: the SDK's own screen over the page, or an element you place yourself.
$("messages").addEventListener("click", () => Snaply.openMessages().catch((error) => say(describe(error))));
$("messages-here").addEventListener("click", () => $("messages-box").replaceChildren(Snaply.messagesElement()));

// 6. Stop the SDK.
$("stop").addEventListener("click", () => {
  Snaply.stop();
  say("Snaply stopped.");
});

// 7. Register. `user` is optional — without it this stays an anonymous device that support finds
//    by its support code.
Snaply.init({
  key: SnaplyKey,
  language: "en", // built in: "en", "hy", "ru"
  user: { id: "usr_20481", name: "Maya Kowalski" },
  redaction: { color: "#333333", label: "HIDDEN", labelColor: "#ffffff" }, // look of hidden areas
  messages: { color: "#0c6b57" }, // colour of the Messages screen
})
  .then(() => {
    say("Connected — this browser is now visible in the console.");
    const supportCode = Snaply.supportCode();
    if (supportCode) $("code").textContent = `Support code: ${supportCode}`;
    if (Snaply.messagesUnread) $("unread").textContent = `(${Snaply.messagesUnread})`;
    if (supportIsHere()) say("Support is already here.");
  })
  .catch((error) => {
    // `origin_mismatch`: this page's domain is not on the product's allowed list.
    // `invalid_key`: the key above is still the placeholder.
    say(`Could not connect: ${describe(error)}`);
  });
