// Run with playwright-cli run-code on the local homepage, from the project root.
// prettier-ignore
async (page) => {
  const cards = [
    ["home", "Data Analyst / Entrepreneur", "Christian", "Ortel."],
    ["projects", "Christian Ortel / Projects", "Selected", "work."],
    ["resume", "Christian Ortel / Résumé", "Career &", "education."],
    ["about", "Christian Ortel / About", "Meet", "Christian."],
    ["contact", "Christian Ortel / Contact", "Get in", "touch."],
  ];
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.locator(".hero-stage.resting .lanyard.rendered").waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => {
    document.documentElement.classList.remove("light");
    document.documentElement.classList.add("dark");
    const copy = document.querySelector(".hero-copy");
    const brand = document.querySelector(".brand").cloneNode(true);
    brand.querySelector("span").textContent = "christianortel.com";
    copy.append(brand);
  });
  await page.addStyleTag({
    content: `
      .site-header, .hero-foot, .hero-copy p, .actions, .project-strip, .flip-cue { display: none }
      .hero-stage { --hero-height: 630px; --strip: 0px }
      .hero .hero-copy { width: 60% }
      .hero h1 { font: 395 137px/0.96 var(--font-display); margin: 51px 0 35px }
      .hero h1 em { font-weight: 380 }
      .hero .role { font-size: 21px; gap: 16px }
      .hero .role span { width: 48px; height: 3px }
      .hero .brand span { font-size: 24px; font-weight: 480; margin-left: 16px }
      .hero .mark { width: 53px }
      .hero .lanyard { height: 688px; top: -54px; left: 77% }
      .hero .signal-field { mask-image: linear-gradient(90deg, transparent, #0001 24%, #0006 44%, black 60%) }
      .hero .light-field { opacity: .4 }
    `,
  });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await document.querySelector(".static-front").decode();
    const texture = new Image();
    texture.src = "/badge/threads.webp";
    await texture.decode();
  });
  await page.waitForFunction(() => {
    const canvas = document.querySelector(".signal-field");
    return canvas.width > 1200 && canvas.height > 630;
  });
  const paths = [];
  for (const [route, role, line, accent] of cards) {
    await page.evaluate(
      async ({ role, line, accent }) => {
        const copy = document.querySelector(".hero-copy");
        const [left, right] = role.split(" / ");
        const slash = document.createElement("i");
        slash.textContent = "/";
        copy
          .querySelector(".role")
          .replaceChildren(document.createElement("span"), left, slash, right);
        const italic = document.createElement("em");
        italic.textContent = accent;
        const heading = copy.querySelector("h1");
        heading.replaceChildren(line, document.createElement("br"), italic);
        await document.fonts.ready;
        if (heading.offsetHeight > 270 || heading.scrollWidth > heading.clientWidth) {
          throw new Error("Heading does not fit: " + line);
        }
      },
      { role, line, accent },
    );
    const path = "public/og/" + route + "-v2.jpg";
    await page.screenshot({ path, type: "jpeg", quality: 94, scale: "css" });
    paths.push(path);
  }
  return paths;
}
