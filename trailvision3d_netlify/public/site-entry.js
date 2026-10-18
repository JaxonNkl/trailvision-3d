// Existing installed PWAs may still launch at /. Keep their entry in the atlas.
if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true){window.location.replace('/mapa/'+window.location.search+window.location.hash);}
