const $ = (s) => document.querySelector(s);
let capT;
function cap(text) {
  const c = $("#cap"); c.classList.remove("on"); clearTimeout(capT);
  capT = setTimeout(() => { if (text) { c.innerHTML = text; c.classList.add("on"); } }, text && c.textContent ? 450 : 0);
}
function run(T, duration) {
  window.start = () => { for (const [t, f] of T) setTimeout(f, t); };
  window.DURATION = duration;
  if (location.hash === "#play") window.start();
}
