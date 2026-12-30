import runtime from 'virtual:editor-runtime';

// Only the bundled runner is embedded in the document. Edited code travels as
// structured data to a sandbox with no same-origin, fetch or popup privileges.
const stylesheet = document.querySelector<HTMLLinkElement>('link[data-playground-stylesheet]');
if (!stylesheet) throw new Error('Missing Playground stylesheet');
const styles = new URL(stylesheet.href);
export const frameDocument = `<!doctype html>
<html><head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline' ${styles.origin}${styles.pathname}; img-src data: blob:; font-src data: https://cdn.jsdelivr.net/npm/@fontsource-variable/ https://cdn.jsdelivr.net/npm/@fontsource/; base-uri 'none'; form-action 'none'">
<link rel="stylesheet" href="${styles.href}">
<style>
html,body { background:transparent; margin:0; }
body { display:grid; align-items:center; min-height:100vh; }
#app { display:grid; grid-template-columns:minmax(0,1fr); justify-items:center; align-content:center; min-width:0; gap:var(--neoverse-space-5); padding:var(--neoverse-space-3); }
#app > * { min-width:0; max-width:100%; }
</style></head>
<body class="font-sans text-primary antialiased"><div id="app"></div>
<script>
addEventListener('message', ({source,data}) => {
  if (source !== parent || data?.type !== 'appearance') return;
  const root = document.documentElement;
  root.dataset.theme = data.theme;
  root.dataset.neoverseMaterial = data.material;
  root.lang = data.lang;
});
new ResizeObserver(([entry]) => parent.postMessage({type:'height', height:entry.target.offsetHeight}, '*')).observe(document.getElementById('app'));
${runtime.replace(/<\/script/gi, '<\\/script')}
</script></body></html>`;
