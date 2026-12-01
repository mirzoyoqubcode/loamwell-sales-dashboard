// Plain module (no "use client") so the server layout can inline the string.
const THEME_KEY = "lw-theme";
const QUERY = "(prefers-color-scheme: dark)";

/** Runs before first paint (inlined in <head>) so there is no flash of the wrong theme. */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');var d=t==='dark'||(t!=='light'&&window.matchMedia('${QUERY}').matches);var r=document.documentElement;r.dataset.theme=d?'dark':'light';r.style.colorScheme=d?'dark':'light';}catch(e){}})();`;
