import './style.css';
import './install';
const root=document.querySelector<HTMLDivElement>('#app')!;
root.innerHTML='<section class="startup" aria-label="Uruchamianie mapy"><div class="startup-logo">△ TRAILVISION</div><h1>Twoja następna wyprawa</h1><p role="status">Przygotowujemy mapę Karkonoszy i Gór Izerskich…</p><button type="button" hidden>Spróbuj ponownie</button></section>';
root.dataset.shellReadyMs=String(Math.round(performance.now()));
// Give the lightweight shell a paint before downloading/evaluating the 3D app.
requestAnimationFrame(()=>requestAnimationFrame(()=>{
 void import('./main').catch(()=>{
  root.innerHTML='<section class="startup"><div class="startup-logo">△ TRAILVISION</div><h1>Mapa nie została wczytana</h1><p role="alert">Sprawdź połączenie z internetem i spróbuj ponownie.</p><button type="button">Spróbuj ponownie</button></section>';
  root.querySelector('button')!.onclick=()=>window.location.reload();
 });
}));
