# watch-reader (source)
- content.html : the document. Display math in <tex>…</tex>, inline math in <itex>…</itex>, {{PLOT}} = sample chart.
- shell.html   : page frame, CSS and the Crown/drag script. {{CONTENT}} is replaced by content.html.
- build.mjs    : pre-renders all TeX to SVG with mathjax-full@3 and writes ../index.html.
  Run: npm i mathjax-full@3 (anywhere), then MATHJAX_DIR=<that>/node_modules node build.mjs
