import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, writeFileSync } from "node:fs";
// UI error states must not depend on whether the developer has live credentials.
test.beforeEach(async ({ page }) => {
  await page.route("**/api/public/rooms/*/messages*", (route) =>
    route.fulfill({
      status: 503,
      json: { error: "Conversation unavailable for this test." },
    }),
  );
});
test("chat-first public page, intentional join, keyboard dismissal and room context", async ({
  page,
}) => {
  const auth: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/auth/v1/")) auth.push(r.url());
  });
  await page.goto("/");
  await expect(page.getByLabel("Demo identity")).toHaveCount(0);
  await expect(page.getByText("Local demo · sample conversations")).toHaveCount(
    0,
  );
  const testSession = await page.request.post("/api/demo/session", {
    data: { id: "10000000-0000-4000-8000-000000000001" },
  });
  expect(testSession.ok()).toBe(false);
  await expect(page).toHaveTitle(/Peak Unemployment/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "The Unemployment Lounge",
  );
  await expect(
    page.getByRole("heading", { name: "Couldn’t load the conversation." }),
  ).toBeVisible();
  expect(auth).toEqual([]);
  const quickRooms = page.getByRole("navigation", { name: "Quick rooms" });
  await quickRooms.getByRole("link", { name: "Design" }).click();
  await expect(page.locator("#public-room-title")).toHaveText(
    "Design & Creative",
  );
  await expect(
    quickRooms.getByRole("link", { name: "Design" }),
  ).toHaveAttribute("aria-current", "page");
  await page.locator(".ah-room-switcher summary").click();
  await page
    .getByRole("navigation", { name: "Public chatrooms" })
    .getByRole("link", { name: "Tech & Software" })
    .click();
  await expect(page).toHaveURL(/rooms\/tech/);
  await expect(page.locator("#public-room-title")).toHaveText(
    "Tech & Software",
  );
  await page.getByRole("button", { name: "Join in", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Continue" })).toBeDisabled();
  await expect(dialog.getByLabel("Username")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Join in", exact: true }),
  ).toBeFocused();
  await expect(page).toHaveURL(/rooms\/tech/);
  expect(auth).toEqual([]);
  await page.goto("/app/messages");
  await expect(page).toHaveURL(/join/);
});
test("responsive screenshots, reflow, accessible themes and modal", async ({
  page,
}) => {
  test.setTimeout(120000);
  mkdirSync("docs/screenshots", { recursive: true });
  mkdirSync("docs/audits", { recursive: true });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Couldn’t load the conversation." }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 390, 430, 600, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: width < 650 ? 844 : 1000 });
    await expect(
      page.getByRole("link", { name: "Sign in", exact: true }),
    ).toBeVisible();
    const navigation = await page.locator(".ah-header-actions").boundingBox();
    const heading = await page.locator(".ah-arrival").boundingBox();
    expect(navigation!.y + navigation!.height).toBeLessThanOrEqual(heading!.y);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `overflow at ${width}`,
    ).toBe(true);
    const box = await page.locator(".home-chat").boundingBox();
    expect(box!.y).toBeLessThan(width < 650 ? 650 : 800);
    if ([390, 768, 1440].includes(width))
      await page.screenshot({
        path: `docs/screenshots/redesign-${width}.png`,
        fullPage: true,
      });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  const reports = [];
  for (const theme of ["light", "dark"]) {
    await page
      .getByRole("radio", {
        name: theme === "dark" ? "Night Shift" : "Day Shift",
        exact: true,
      })
      .check();
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    reports.push({ theme, violations: result.violations });
    await page.screenshot({
      path: `docs/screenshots/redesign-${theme}-desktop.png`,
    });
    expect(result.violations, JSON.stringify(result.violations)).toEqual([]);
  }
  await page.getByRole("button", { name: "Join in", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  const modal = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  reports.push({ theme: "dark-modal", violations: modal.violations });
  expect(modal.violations).toEqual([]);
  await page.screenshot({ path: "docs/screenshots/redesign-join.png" });
  await page.keyboard.press("Escape");
  await page.getByRole("radio", { name: "Day Shift", exact: true }).check();
  await page.setViewportSize({ width: 1280, height: 1000 });
  // Reflow equivalent to a 1280px viewport at 400% browser zoom (320 CSS px).
  await page.setViewportSize({ width: 320, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    "200% text resize",
  ).toBe(true);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "";
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-reduced", "true");
  writeFileSync(
    "docs/audits/axe-public.json",
    JSON.stringify(reports, null, 2),
  );
});
test("public HTML and real not-found status are available before JavaScript", async ({
  request,
  page,
}) => {
  const html = await request.get("/");
  expect(html.status()).toBe(200);
  expect(await html.text()).toContain("The Unemployment Lounge");
  expect(await html.text()).toContain("application/ld+json");
  const privacy = await request.get("/privacy");
  expect(privacy.status()).toBe(200);
  expect(await privacy.text()).toContain("Privacy");
  const missing = await request.get("/missing");
  expect(missing.status()).toBe(404);
  expect(missing.headers()["x-robots-tag"]).toContain("noindex");
  await page.goto("/missing");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Looks like this page is between jobs too.",
  );
});
test("isolated guest fixtures: empty, populated, safe text, and gated reactions", async ({
  page,
}) => {
  // Fixtures are only intercepted in this test. Production never serves sample activity.
  let items: unknown[] = [];
  await page.route("**/api/public/rooms/*/messages*", (route) =>
    route.fulfill({ json: { room: { slug: "lounge" }, items, next: null } }),
  );
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Quiet in here/ }),
  ).toBeVisible();
  await page.screenshot({ path: "docs/screenshots/after-hours-empty.png" });
  items = [
    {
      id: "fixture-1",
      content: '<script>alert("fixture")</script>',
      created_at: "2026-11-03T08:00:00Z",
      deleted_at: null,
      author: { username: "TEST_FIXTURE", avatar_seed: "fixture" },
      reactions: [{ emoji: "🎉", count: 1 }],
    },
  ];
  await page.reload();
  await expect(
    page.getByText('<script>alert("fixture")</script>', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Auto-refresh · every 15s")).toBeVisible();
  await page.screenshot({
    path: "docs/screenshots/after-hours-test-fixture.png",
  });
  await page
    .getByRole("button", { name: "Join to react 🎉, 1 reactions" })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("system theme follows OS changes and explicit preferences survive reload", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(
    page.getByRole("heading", { name: "Couldn’t load the conversation." }),
  ).toBeVisible();
  await page.getByRole("radio", { name: "System", exact: true }).check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("radio", { name: "Night Shift", exact: true }).check();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content",
    "#0E0E10",
  );
});

test("room discovery supports drag, keyboard, list navigation and remembered selection", async ({
  page,
}) => {
  await page.goto("/");
  const deck = page.getByRole("region", {
    name: "Discover rooms",
    exact: true,
  });
  await deck.scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Next room", exact: true }).click();
  await expect(deck.getByRole("heading")).toHaveText("Tech & Software");
  await deck.focus();
  await page.keyboard.press("ArrowRight");
  await expect(deck.getByRole("heading")).toHaveText("Design & Creative");
  const card = page.locator(".deck-card");
  await card.scrollIntoViewIfNeeded();
  const box = (await card.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 110);
  await page.mouse.down();
  // Motion samples gestures on animation frames. Unpaced synthetic moves can
  // coalesce into one event on fast CI runners and never start the drag.
  for (let step = 1; step <= 12; step++) {
    await page.mouse.move(box.x + box.width / 2 - step * 12.5, box.y + 110);
    await page.evaluate(() => new Promise(requestAnimationFrame));
  }
  await page.mouse.up();
  await expect(deck.getByRole("heading")).toHaveText("Business & Finance");
  await expect(page).toHaveURL(/\/$/);
  await page.reload();
  await expect(deck.getByRole("heading")).toHaveText("Business & Finance");
  await page.getByRole("button", { name: "List view", exact: true }).click();
  const list = page.getByRole("navigation", { name: "Industry discovery" });
  await expect(list.getByRole("link")).toHaveCount(10);
  await list.getByRole("link", { name: /Tech & Software/ }).click();
  await expect(page).toHaveURL(/rooms\/tech/);
  await expect(page.locator("#public-room-title")).toHaveText(
    "Tech & Software",
  );
});

test("touch discovery changes rooms without entering them", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:5173/");
    await expect(
      page.getByRole("button", { name: "Next room", exact: true }),
    ).toBeEnabled();
    await page.locator(".deck-card").scrollIntoViewIfNeeded();
    const box = (await page.locator(".deck-card").boundingBox())!;
    const cdp = await context.newCDPSession(page);
    const start = { x: box.x + box.width * 0.75, y: box.y + 110 };
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [start],
    });
    for (let step = 1; step <= 10; step++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: start.x - step * 14, y: start.y }],
      });
      await page.waitForTimeout(16);
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(page.locator(".deck-card h3")).toHaveText("Tech & Software");
    await expect(page).toHaveURL(/\/$/);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  } finally {
    await context.close();
  }
});

test("profile and authentication materials remain readable in both themes", async ({
  page,
}) => {
  // Public-profile fixture exercises presentation only; no account is created.
  await page.route("**/api/users/qa_profile", (route) =>
    route.fulfill({
      json: {
        id: "10000000-0000-4000-8000-000000000001",
        username: "qa_profile",
        display_name: "QA profile preview",
        avatar_seed: "iris-profile",
        created_at: "2026-11-01T12:00:00Z",
        bio: "A profile fixture for layout and accessibility checks.",
        mood: "Taking a breather",
        profession: "Product Designer",
        industry_id: "design",
        public_status: "Between projects",
        employment_status: null,
        history: null,
      },
    }),
  );
  for (const theme of ["light", "dark"]) {
    await page.goto("/");
    await expect(
      page.getByRole("button", { name: "Next room", exact: true }),
    ).toBeEnabled();
    await page
      .getByRole("radio", {
        name: theme === "dark" ? "Night Shift" : "Day Shift",
        exact: true,
      })
      .check();
    for (const path of ["/u/qa_profile", "/auth"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          `${path}, ${theme}, ${width}`,
        ).toBe(true);
      }
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
        .analyze();
      expect(result.violations).toEqual([]);
      await page.screenshot({
        path: `docs/screenshots/iris-${path.includes("/u/") ? "profile-fixture" : "auth"}-${theme}.png`,
      });
    }
  }
});
