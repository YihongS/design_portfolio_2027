/* Site analytics (PostHog, US cloud).
 * Captures: page views, time on page, scroll depth, clicks (autocapture), heatmaps,
 * session replay (mouse movement, text inputs masked), device / browser / OS, GeoIP,
 * which case-study sections were actually read, and the "?r=" source code of the link.
 *
 * Setup: paste the project API key below. Empty key = nothing loads.
 * Never sends from localhost. Local test without a key: add ?telemetry=debug (logs to console only).
 * Owner opt-out on this browser: open any page with ?notrack (undo with ?track).
 * The Claude and Codex apps' own browsers never send. Every event carries traffic_type (human | automated)
 * and, for visits sent from an AI assistant's answer, ai_referrer (chatgpt.com, perplexity.ai...).
 */
(function () {
  if (window.__yhTelemetry) return;   // the case-page gate may load this twice
  window.__yhTelemetry = 1;
  var POSTHOG_KEY = "phc_yHGB2NQTZVYHEBSkdSKGidg6JnXt34WoGXzAMCWW2pYH";                          // phc_... from PostHog > Project settings
  var API_HOST = "https://us.i.posthog.com";
  var UI_HOST = "https://us.posthog.com";

  var url = new URL(location.href);
  var q = url.searchParams;
  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === "file:";
  var debug = q.get("telemetry") === "debug";

  try {
    if (q.has("notrack")) localStorage.setItem("yh-notrack", "1");
    if (q.has("track")) localStorage.removeItem("yh-notrack");
    if (localStorage.getItem("yh-notrack") === "1") { if (debug) console.info("[telemetry] owner opt-out"); return; }
  } catch (e) {}

  // The Claude and Codex desktop apps' built-in browsers (UA "Claude/<ver>", "Codex/<ver>") are Yihong
  // or an agent checking the site: never counted. ?telemetry=debug still loads it there for testing.
  var ua = navigator.userAgent || "";
  if (/\b(Claude|Codex)\/\d/.test(ua) && !debug) return;

  // Human or automated? Crawlers that skip JavaScript never reach this file. Browser agents
  // (ChatGPT agent, Comet, Playwright scripts...) do: tag them rather than drop them.
  var automated = navigator.webdriver === true ||
    /HeadlessChrome|Puppeteer|Playwright|Selenium|PhantomJS|bot\b|crawl|spider|GPTBot|ChatGPT|OAI-SearchBot|Perplexity|Claude-|anthropic|Bytespider|CCBot/i.test(ua);
  // People who came from an AI assistant's answer (a human click, but the AI sent them).
  var ref = "";
  try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : ""; } catch (e) {}
  var aiReferrer = (ref.match(/(^|\.)(chatgpt\.com|chat\.openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com|you\.com|phind\.com|kagi\.com|deepseek\.com|grok\.com)$/) || [])[2] || "";

  function scrub(ev) {
    var re = /#unlock=[\w-]*/g;
    (function walk(o) {
      if (!o || typeof o !== "object") return;
      for (var k in o) {
        if (typeof o[k] === "string" && o[k].indexOf("#unlock=") > -1) o[k] = o[k].replace(re, "#unlock=removed");
        else if (typeof o[k] === "object") walk(o[k]);
      }
    })(ev);
    return ev;
  }

  if (debug && !POSTHOG_KEY) {
    // Console stub so the custom events below can be checked without an account.
    window.posthog = {
      capture: function (n, p) { console.info("[telemetry] capture", n, p || {}); },
      register: function (p) { console.info("[telemetry] register", p); },
      setPersonProperties: function (a, b) { console.info("[telemetry] person", a, b); },
    };
  } else {
    if (!POSTHOG_KEY || (local && !debug)) return;
    /* PostHog loader snippet (official) */
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog&&window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled getFeatureFlag identify setPersonProperties group alias set_config startSessionRecording stopSessionRecording".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    window.posthog.init(POSTHOG_KEY, {
      api_host: API_HOST,
      ui_host: UI_HOST,
      defaults: "2026-08-30",
      person_profiles: "always",        // every visitor gets a profile, so you can see each visit
      autocapture: true,                // clicks, link targets
      capture_pageview: true,
      capture_pageleave: true,          // time on page + max scroll depth
      enable_heatmaps: true,            // click / rage-click / scroll heatmaps
      respect_dnt: true,                // honour Do Not Track
      disable_session_recording: false,
      session_recording: { maskAllInputs: true },
      before_send: scrub,               // never store a #unlock=<key> share link
    });
  }
  // Always look up window.posthog at call time: the loader replaces the stub with the real
  // instance when the library arrives, and calls on a kept stub reference are lost.
  var ph = {
    capture: function () { var p = window.posthog; p.capture.apply(p, arguments); },
    register: function () { var p = window.posthog; p.register.apply(p, arguments); },
    setPersonProperties: function () { var p = window.posthog; p.setPersonProperties.apply(p, arguments); },
  };

  ph.register({ traffic_type: automated ? "automated" : "human" });
  if (aiReferrer) {
    ph.register({ ai_referrer: aiReferrer });
    ph.setPersonProperties({ last_ai_referrer: aiReferrer }, { first_ai_referrer: aiReferrer });
  }

  /* Password gate of a locked case page (built by scripts/build-site.mjs) */
  if (document.getElementById("lock-form")) ph.capture("case_locked_viewed");

  /* Source code: share links as https://<site>/?r=<code>; code list in docs/04-job-tracker.md */
  var ref = q.get("r") || q.get("ref") || q.get("utm_source");
  if (ref) {
    ref = ref.slice(0, 40);
    ph.register({ source_code: ref });
    ph.setPersonProperties({ last_source_code: ref }, { first_source_code: ref });
  }

  /* Which sections were read: fires once per section per page view, after it is in view for 2s */
  function trackSections() {
    if (!("IntersectionObserver" in window)) return;
    var start = Date.now(), seen = {}, timers = {};
    var els = document.querySelectorAll("main section[id], section[id], [data-track-section]");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var el = en.target, id = el.getAttribute("data-track-section") || el.id;
        if (seen[id]) return;
        // "read" = half the section, or half the screen for tall sections, is visible
        var ok = en.isIntersecting && en.intersectionRect.height >=
          Math.min(en.boundingClientRect.height, innerHeight) * 0.5;
        if (ok) {
          if (timers[id]) return;
          timers[id] = setTimeout(function () {
            seen[id] = 1; io.unobserve(el);
            var h = el.querySelector("h1,h2,h3");
            ph.capture("section_viewed", {
              section: id,
              heading: h ? h.textContent.trim().slice(0, 120) : null,
              seconds_since_load: Math.round((Date.now() - start) / 1000),
            });
          }, 2000);
        } else { clearTimeout(timers[id]); timers[id] = null; }
      });
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] });
    els.forEach(function (el) { io.observe(el); });
  }

  /* Outbound / contact / résumé clicks, named so they're easy to chart */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var href = a.getAttribute("href");
    var kind = /^mailto:/.test(href) ? "email" : /\.pdf($|\?)/i.test(href) ? "resume" :
      /linkedin\.com/.test(href) ? "linkedin" : /github\.com/.test(href) ? "github" :
      (a.host && a.host !== location.host) ? "outbound" : null;
    if (kind) ph.capture("contact_clicked", { kind: kind, href: href, text: a.textContent.trim().slice(0, 80) });
  }, true);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", trackSections);
  else trackSections();
})();
