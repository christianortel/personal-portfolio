const article = document.querySelector("article");
const guide = document.querySelector("#guide");
const paragraphs = Array.from(article.querySelectorAll("p"), (node) => ({
  node,
  text: node.textContent,
}));
const anchors = document.querySelector("#anchors");
const ruler = document.querySelector("#ruler");
const size = document.querySelector("#size");
const font = document.querySelector("#font");
const theme = document.querySelector("#theme");

function renderText() {
  for (const { node, text } of paragraphs) {
    node.replaceChildren(
      anchors.checked
        ? AnchorReadText.createAnchoredFragment(document, text, AnchorReadCore.defaults)
        : text,
    );
  }
}
function updateStyle() {
  article.style.fontSize = size.value + "px";
  article.style.fontFamily = font.value;
  document.body.dataset.theme = theme.value;
  guide.hidden = !ruler.checked;
  guide.style.top = "0px";
}
anchors.addEventListener("change", renderText);
for (const control of [size, font, theme, ruler]) control.addEventListener("input", updateStyle);
function placeGuide(event) {
  if (guide.hidden) return;
  const rect = article.getBoundingClientRect();
  const height = guide.offsetHeight;
  const top = Math.min(rect.height - height, Math.max(0, event.clientY - rect.top - height / 2));
  guide.style.top = top + "px";
}
article.addEventListener("pointermove", placeGuide);
article.addEventListener("pointerdown", placeGuide);
renderText();
updateStyle();
