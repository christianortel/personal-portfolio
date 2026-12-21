// Like share-cards.js, run with Playwright's run-code on the local homepage.
// Render over the actual street scene, with no menu chrome or in-game HUD.
async (page) => {
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto(new URL("/", page.url()).href);
  await page.locator(".city-welcome").waitFor();
  await page.locator(".stage canvas").waitFor();
  await page.addStyleTag({
    content: `
    .city-welcome,.welcome-shade {display:none}
    .stage {left: -8%; width: 150%; height: 108%; top:-2%}
    .cover-art {
      position:fixed; left:9.6%; top:50%; transform:translateY(-52%) rotate(-6deg);
      font:1000 125px/.86 "City DM"; text-align:center;
      color:#fffdf4;
    }
    .cover-art strong {
      display:block; position:relative; font-weight:1000;
      -webkit-text-stroke:15px #112943; paint-order:stroke fill;
      text-shadow:0 4px #acaeac,0 9px #10253e,0 14px #10253e,0 16px 22px #08182c70;
    }
    .cover-art strong+strong {font-size:163px;color:#ffda52;text-shadow:0 5px #f0891a,0 10px #132842,0 16px #132842,0 17px 24px #08182c77}
    .cover-art div {display:flex;gap:13px;align-items:center;justify-content:center;margin:26px auto 0;width:max-content;
      color:#fcfff9;background:#085849;border:5px solid #fffdf4;border-radius:60px;
      padding:9px 22px 10px;box-shadow:0 7px #132842;
      font:900 29px/1 "City DM";}
    .cover-art svg {width:36px;height:36px;color:#a4ffe2}
  `,
  });
  await page.evaluate(async () => {
    const art = document.createElement("div");
    art.className = "cover-art";
    art.innerHTML = "<strong>ORTEL</strong><strong>CITY</strong><div>A playable portfolio</div>";
    art.lastChild.prepend(
      document.querySelector(".skybar [aria-label=Controls] svg").cloneNode(true),
    );
    document.body.append(art);
    await document.fonts.ready;
  });
  await page.waitForFunction(() => document.querySelector(".stage canvas").width > 1200);
  await page.screenshot({ path: "public/og/city-v3.jpg", type: "jpeg", quality: 94, scale: "css" });
};
