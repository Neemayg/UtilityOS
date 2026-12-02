/** Runs before first paint (inline in <head>) so a saved dark theme never flashes white. Key must match THEME_KEY in theme.ts. */
export const THEME_BOOT = `try{var t=localStorage.getItem("utilityos.theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
