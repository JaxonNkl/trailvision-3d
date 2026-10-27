export function shouldPeekPlaybackPanel(mode, isMobile) {
  return isMobile && mode === "playback";
}

// A change in layout must not override the visitor's decision to see the map.
export function panelAfterBreakpoint(isMobile,expanded){
 return {peek:isMobile&&!expanded,collapsed:!isMobile&&!expanded};
}

// Explicitly closing the panel should also dismiss a software keyboard. Keep
// button focus intact for keyboard/screen-reader users, and never blur outside.
export function dismissPanelKeyboard(panel,doc=document){
 const active=doc.activeElement;
 if(active&&panel.contains(active)&&active.matches('input,textarea,select'))active.blur();
}
