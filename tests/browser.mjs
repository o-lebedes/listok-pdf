import { chromium } from "playwright-core";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const url = process.env.TEST_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "chrome",
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(30000);
  const errors = [],
    requests = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.log(m.text().slice(0, 250));
    }
  });
  p.context().on("request", (r) => {
    if (
      !r.url().startsWith("edge://") &&
      !r.url().startsWith("blob:") &&
      !r.url().startsWith("data:")
    )
      requests.push([r.method(), r.url(), r.postData()]);
  });
  const snap = async (name) => {
    await p.evaluate(() => document.fonts.ready);
    const credit = p.locator(".copyright:visible");
    assert.equal(await credit.count(), 1);
    assert.equal(await credit.innerText(), "© 2027 SHERUS");
    await p.waitForTimeout(360);
    await p.screenshot({
      path:
        "screenshots/" +
        (process.env.CHANNEL || "chrome") +
        "/" +
        name +
        ".png",
      animations: "disabled",
    });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  };
  const click = async (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.emulateMedia({
    reducedMotion: "no-preference",
    colorScheme: "light",
  });
  async function checkAccents() {
    const cards = p.locator(".popular .card");
    const colors = () =>
      cards.evaluateAll((items) =>
        items.map((card) => [
          getComputedStyle(card).borderTopColor,
          getComputedStyle(card.querySelector("svg")).stroke,
          getComputedStyle(card.querySelector("span")).color,
        ]),
      );
    await cards.evaluateAll((items) =>
      Promise.all(
        items.flatMap((el) => el.getAnimations().map((a) => a.finished)),
      ),
    );
    const idle = await colors();
    assert.equal(new Set(idle.map(([, icon]) => icon)).size, 6);
    for (const [border, icon, title] of idle) {
      assert.equal(border, idle[0][0]);
      assert.equal(title, idle[0][2]);
      assert.notEqual(title, icon);
      assert.notEqual(border, icon);
    }
    await cards.first().hover();
    await p.waitForTimeout(260);
    const icon = idle[0][1];
    assert.deepEqual(await colors(), [[icon, icon, icon], ...idle.slice(1)]);
    await p.mouse.move(1, 1);
    await p.waitForTimeout(260);
    assert.deepEqual(await colors(), idle);
  }
  await p.goto(url);
  await p.waitForSelector('.mascot[opacity="1"]');
  assert.equal(
    await p
      .locator("#root")
      .evaluate((el) => Number(getComputedStyle(el).zoom)),
    0.95,
  );
  for (const [width, height] of [
    [360, 800],
    [390, 844],
    [768, 1024],
    [1366, 768],
    [1920, 1080],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height });
    await snap(width);
    await click("Сменить тему");
    await snap(width + "-dark");
    await click("Сменить тему");
    const [chooser] = await Promise.all([
      p.waitForEvent("filechooser"),
      p.locator(".action .primary").click(),
    ]);
    assert(chooser.isMultiple());
    await chooser.setFiles([]);
    await p.mouse.move(1, 1);
  }
  assert.equal(await p.locator(".popular .card").count(), 6);
  assert.equal(await p.locator("header canvas").count(), 0);
  assert(requests.some((x) => x[1].includes("/pdf-")));
  assert(requests.some((x) => x[1].includes("/pdf.worker.")));
  await checkAccents();
  await click("Сменить тему");
  await p.reload();
  await p.waitForSelector("html.dark");
  await snap("dark");
  await checkAccents();
  assert.equal(
    await p
      .locator(".mascot")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
    4,
  );
  const eyeHeight = (time) =>
    p.locator(".blink").evaluate((eyes, ms) => {
      const [blink] = eyes.getAnimations();
      blink.pause();
      blink.currentTime = ms;
      return new DOMMatrix(getComputedStyle(eyes).transform).d;
    }, time);
  assert.equal(await eyeHeight(0), 1);
  assert((await eyeHeight(3280)) < 0.2);
  assert.equal(await eyeHeight(3400), 1);
  const eyes = p.locator(".blink");
  const position = await eyes.boundingBox();
  await p.mouse.move(1400, 850);
  await p.waitForTimeout(220);
  assert.deepEqual(await eyes.boundingBox(), position);
  await p.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await p
      .locator(".mascot")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  );
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await click("Сменить тему");
  await click("Все инструменты");
  await p.locator("dialog input").fill("поворот");
  assert.equal(await p.locator("dialog .card").count(), 2);
  assert(
    await p
      .locator("dialog")
      .getByRole("button", { name: /Повернуть страницы/ })
      .isVisible(),
  );
  await snap("catalog");
  await p.keyboard.press("Escape");
  await p.locator("dialog").waitFor({ state: "hidden" });
  await click("RU");
  await click("English");
  await click("EN");
  await click("Русский");
  await click("Как это работает");
  const link = p.getByRole("link", { name: "Лицензии и авторские права" });
  assert.equal(await link.getAttribute("href"), "./vendor/NOTICES.txt");
  const response = await p.request.get(
    new URL(await link.getAttribute("href"), url).href,
  );
  assert(response.ok());
  const notices = await response.text();
  assert(notices.startsWith(readFileSync("LICENSE", "utf8").trim()));
  for (const part of [
    "Liberation Sans 2.1.5",
    "Adobe AFM",
    "Niklas von Hertzen",
    "Christopher Brown",
    "Devon Govett",
    "Mozilla Foundation",
  ]) {
    assert(notices.includes(part), part);
  }
  await p.keyboard.press("Escape");
  await p.locator("dialog").waitFor({ state: "hidden" });
  const pdf = await PDFDocument.create();
  const fonts = await Promise.all(
    [
      StandardFonts.Helvetica,
      StandardFonts.HelveticaBold,
      StandardFonts.HelveticaOblique,
      StandardFonts.HelveticaBoldOblique,
    ].map((name) => pdf.embedFont(name)),
  );
  for (let i = 0; i < 3; i++) {
    const page = pdf.addPage([420 + i * 20, 560]);
    fonts.forEach((font, row) => {
      page.drawText("Aa 0123 / " + font.name, {
        x: 34,
        y: 355 - 34 * row,
        font,
        size: 16,
      });
    });
    page.drawRectangle({
      x: 30,
      y: 410,
      width: 330,
      height: 100,
      color: rgb(0.05, 0.37, 0.22),
    });
    page.drawText("Listok.pdf   /   " + (i + 1), {
      x: 50,
      y: 444,
      size: 30,
      color: rgb(1, 1, 1),
    });
  }
  const file = {
    name: "private-check.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await pdf.save()),
  };
  // Delay only the PDF.js worker to test cancellation during startup.
  const slow = await browser.newPage({
    serviceWorkers: "block",
    viewport: { width: 360, height: 800 },
  });
  let release;
  const blocked = new Promise((resolve) => {
    release = resolve;
  });
  await slow.route("**/pdf.worker*.mjs", async (route) => {
    await blocked;
    await route.continue();
  });
  await slow.goto(url);
  const picker = slow.locator("input[type=file]");
  await picker.setInputFiles([file, file]);
  await slow.waitForSelector('.load-panel progress[value="6"]');
  assert.match(await slow.locator(".load-label").innerText(), /1\/2/);
  await slow.getByRole("button", { name: "Отменить" }).click();
  await slow.locator(".load-panel").waitFor({ state: "detached" });
  assert.equal(await slow.locator(".document-tab").count(), 0);
  release();
  await picker.setInputFiles(file);
  await slow.waitForSelector(".viewport canvas");
  await slow.close();
  const input = p.locator("input[type=file]");
  await input.setInputFiles({ ...file, buffer: Buffer.from("bad") });
  await p.waitForSelector("[role=alert]");
  await click("Закрыть");
  await input.setInputFiles([file, { ...file, name: "second.pdf" }]);
  await p.waitForSelector(".viewport canvas");
  await p.waitForSelector("aside canvas");
  await snap("editor");
  for (const face of ["Regular", "Bold", "Italic", "BoldItalic"]) {
    const font = "LiberationSans-" + face + ".ttf";
    assert(
      requests.some(([, href]) => href.endsWith("/standard_fonts/" + font)),
      font,
    );
  }
  const fontChecks = await p.evaluate(async () => {
    const result = [];
    for (const variant of ["Regular", "Bold", "Italic", "BoldItalic"]) {
      const face = new FontFace(
        "Test" + variant,
        "url(./vendor/standard_fonts/LiberationSans-" + variant + ".ttf)",
      );
      await face.load();
      document.fonts.add(face);
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.font = "32px Test" + variant;
      const width = ctx.measureText("Листок").width;
      result.push(face.status === "loaded" && width > 60 && width < 170);
      document.fonts.delete(face);
    }
    return result;
  });
  assert(fontChecks.every(Boolean));
  const fitPage = p.getByTitle("Страница целиком");
  await fitPage.click();
  await p.waitForFunction(
    () => {
      const area = document.querySelector(".viewport");
      return area.scrollHeight <= area.clientHeight + 1;
    },
    null,
    { timeout: 4000 },
  );
  assert.equal(await fitPage.getAttribute("aria-pressed"), "true");
  await click("second.pdf");
  assert.equal(await fitPage.getAttribute("aria-pressed"), "false");
  await click("private-check.pdf");
  assert.equal(await fitPage.getAttribute("aria-pressed"), "true");
  await fitPage.click();
  await p.getByTitle("Увеличить").click();
  await click("125%");
  await click("Повернуть");
  await click("Сдвинуть вправо");
  await click("Дублировать");
  await click("Удалить страницу");
  await click("Отменить");
  await click("Повторить");
  await click("second.pdf");
  await click("• private-check.pdf");
  p.once("dialog", (d) => d.dismiss());
  await click("Листок.pdf");
  assert.equal(await p.locator(".document-tab").count(), 2);
  assert.equal(await p.locator("dialog[open]").count(), 0);
  p.on("dialog", (d) => d.accept());
  const download = p.waitForEvent("download");
  await click("Скачать");
  const check = await PDFDocument.load(
    readFileSync(await (await download).path()),
  );
  assert.deepEqual(
    check.getPages().map((x) => [x.getWidth(), x.getRotation().angle]),
    [
      [440, 0],
      [420, 90],
      [460, 0],
    ],
  );
  await click("К оригиналу");
  for (const [width, height] of [
    [1920, 1080],
    [1440, 900],
    [1366, 768],
    [768, 1024],
    [390, 844],
    [360, 800],
  ]) {
    await p.setViewportSize({ width, height });
    for (const dark of [false, true]) {
      if (dark) await click("Сменить тему");
      await snap("workspace-" + width + (dark ? "-dark" : ""));
      const bounds = await p.locator(".working header").boundingBox();
      assert(
        bounds && Math.abs(bounds.x) < 1 && Math.abs(bounds.width - width) < 1,
      );
      assert(
        await p.evaluate(() => {
          const view = document
            .querySelector(".viewport")
            .getBoundingClientRect();
          const bar = document
            .querySelector(".toolbar")
            .getBoundingClientRect();
          return (
            (bar.left >= view.right || bar.top >= view.bottom) &&
            bar.bottom <= innerHeight + 1 &&
            bar.right <= innerWidth + 1
          );
        }),
      );
      if (dark) await click("Сменить тему");
    }
  }
  await p.locator(".close-tab").hover();
  await snap("editor-mobile");
  async function checkActiveTab(name) {
    assert.equal(await p.locator(".close-tab").count(), 1);
    const active = p.locator('.document-tab:has([aria-pressed="true"])');
    assert.equal(
      await active.locator(".close-tab").getAttribute("aria-label"),
      "Закрыть документ " + name,
    );
    assert.notEqual(
      await active.evaluate((el) => getComputedStyle(el).backgroundColor),
      "rgba(0, 0, 0, 0)",
    );
  }
  await checkActiveTab(file.name);
  await click("second.pdf");
  await checkActiveTab("second.pdf");
  await click("Сменить тему");
  await p.locator(".close-tab").hover();
  await snap("editor-mobile-second-dark");
  await click("Закрыть документ second.pdf");
  await checkActiveTab(file.name);
  assert.equal(await p.locator(".document-tab").count(), 1);
  await click("Сменить тему");
  await input.setInputFiles([{ ...file, name: "third.pdf" }]);
  await p.waitForSelector(".document-tab:nth-child(3)");
  await click("Повернуть");
  await click("Листок.pdf");
  await p.waitForSelector(".hero");
  assert.equal(await p.locator("dialog[open]").count(), 0);
  await p.reload();
  await p.waitForSelector(".hero");
  const dt = await p.evaluateHandle((bytes) => {
    const dt = new DataTransfer();
    dt.items.add(
      new File([new Uint8Array(bytes)], "private-check.pdf", {
        type: "application/pdf",
      }),
    );
    return dt;
  }, Array.from(file.buffer));
  await p.dispatchEvent(".hero", "dragover", { dataTransfer: dt });
  await p.waitForSelector(".drop");
  await p.dispatchEvent(".hero", "drop", { dataTransfer: dt });
  await p.waitForSelector(".viewport canvas");
  await p.getByTitle("Закрыть документ").click();
  await p.waitForSelector(".hero");
  if (await p.evaluate(() => !!navigator.serviceWorker?.controller)) {
    const cached = await p.evaluate(async () => {
      const cache = await caches.open("listok-assets-v1");
      return (await cache.keys()).map((key) => key.url);
    });
    assert(cached.some((path) => path.includes("/pdf-")));
    assert(
      cached.every(
        (path) =>
          path.startsWith(url + "assets/") && !path.includes("private-check"),
      ),
    );
  }
  const bad = requests.filter(
    ([method, href, body]) =>
      method !== "GET" ||
      !href.startsWith(url) ||
      body ||
      href.includes("private-check"),
  );
  console.log(requests.length, "requests", bad);
  assert.deepEqual(bad, []);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
