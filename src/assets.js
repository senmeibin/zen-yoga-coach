// Files under static/ are served next to index.html; resolve against the page so any sub-path works.
export const asset=p=>new URL(p,document.baseURI).href;
