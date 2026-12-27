// Ordre imposé par Playgama : le Bridge d'abord, puis le jeu (avec sa progression), puis « game_ready ».
(async () => {
  const b = window.bridge; try { await b.initialize(); } catch (e) { console.warn('Bridge', e); }
  const lang = String(b.platform.language || 'en').toLowerCase().startsWith('fr') ? 'fr' : 'en', dir = 'js-' + lang; document.documentElement.lang = lang;
  const boot = document.createElement('div'); boot.id = 'boot'; boot.innerHTML = '<b>Nova Party</b><i><u></u></i>'; document.body.append(boot); const bar = boot.querySelector('u'); const step = (p) => { bar.style.width = p + '%'; try { b.setGameLoadingProgress?.(p); } catch { /* ancienne version */ } };
  const list = window.NP_FILES.map((f) => f.replace('js/', dir + '/')); let n = 0; step(3); await Promise.all(list.map((f) => fetch(f).then((r) => r.arrayBuffer()).catch(() => {}).then(() => step(3 + Math.round(++n / list.length * 90)))));
  const { body } = await import('./' + dir + '/body.js'); const t = document.createElement('template'); t.innerHTML = body; document.body.prepend(t.content); await import('./' + dir + '/app.js'); step(100);
})();
