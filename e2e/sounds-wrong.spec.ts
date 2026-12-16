import { test, expect, type BrowserContext } from "@playwright/test";
import { act, defaults, emptyScore, project, type Player, type Room, type Riddle } from "../lib/play-point-core/sounds-wrong-engine";

const path = "/games/sounds-wrong?code=ABCDEF";
const riddle: Riddle = {
  id: "browser-sample", category: "Household objects", difficulty: "Easy", rating: "Cheeky", active: true, version: 1,
  answer: "Clothes iron", aliases: ["iron"], clues: ["I get hot when you turn me on.", "My sole is smooth.", "I flatten shirts."],
};
const player = (id: string, name: string, spectator = false): Player => ({
  ...emptyScore(), id, name, spectator, tokenHash: id, seat: 0, adult: false, named: false,
});

test("host, guest and public display share the round and recover after refresh", async ({ browser, page }, info) => {
  // Three independent browser contexts exercise separate phones and a crowd display.
  test.setTimeout(90_000);
  const host = player("host", "Host");
  const guest = player("guest", "Guest");
  const viewer = player("viewer", "Crowd", true);
  const state: Room = {
    code: "ABCDEF", hostPlayerId: host.id, hostAccountId: "account", players: [host],
    config: { ...defaults, seconds: 0, rounds: 5 }, phase: "lobby", round: 0, clue: 0, step: 0, deadline: null,
    paused: false, remaining: null, deck: [], history: [], entries: [], ballot: [], votes: {}, nominations: {},
  };
  let version = 1;
  let submissions = 0;
  const contextOptions = { baseURL: info.project.use.baseURL, viewport: info.project.use.viewport };
  const guestContext = await browser.newContext(contextOptions);
  const viewerContext = await browser.newContext(contextOptions);
  async function backend(context: BrowserContext) {
    await context.route("**/api/games/sounds-wrong**", async route => {
      const req = route.request();
      const body = req.method() === "POST" ? req.postDataJSON() : {};
      const id = body.playerId ?? req.headers()["x-room-player"];
      let p = state.players.find(item => item.id === id);
      const now = Date.now();
      try {
        if (body.intent === "host_status") return route.fulfill({ json: { canRecover: false } });
        if (body.intent === "create") p = host;
        if (body.intent === "join") {
          p = body.watch ? viewer : guest;
          if (!state.players.includes(p)) state.players.push(p);
          version++;
        }
        if (!p) return route.fulfill({ status: 403, json: { error: "Invalid player session." } });
        if (body.action) {
          if (body.action === "submit") submissions++;
          act(state, p, body.action, body.payload, [riddle, ...Array.from({ length: 4 }, (_, index) => ({
            ...riddle, id: `extra-${index}`,
          }))], now, "entry-" + version++);
        }
        await route.fulfill({ json: { code: state.code, playerId: p.id, token: p.id, state: project(state, p, now, version) } });
      } catch (error) {
        await route.fulfill({ status: 400, json: { error: (error as Error).message } });
      }
    });
    await context.route("**/api/games/social-room-control", async route => {
      const { playerId, action } = route.request().postDataJSON();
      if (action === "quit" && playerId === host.id) state.playAmplifiedEndedAt = new Date().toISOString();
      await route.fulfill({ json: { success: true, isHost: playerId === host.id, ended: Boolean(state.playAmplifiedEndedAt) } });
    });
  }
  const guestPage = await guestContext.newPage();
  const crowdPage = await viewerContext.newPage();
  try {
    await Promise.all([page.context(), guestContext, viewerContext].map(backend));
    await page.goto("/games/sounds-wrong");
    await page.getByLabel("Your name").fill("Host");
    await page.getByRole("button", { name: "Create Room" }).click();
    await guestPage.goto(path);
    await expect(guestPage.getByRole("button", { name: "Rejoin as Host" })).toHaveCount(0);
    await guestPage.getByLabel("Your name").fill("Guest");
    await guestPage.getByRole("button", { name: "Join Room" }).click();
    await crowdPage.goto(path);
    await crowdPage.getByLabel("Your name").fill("Crowd");
    await crowdPage.getByRole("button", { name: "Watch Game" }).click();
    await page.getByRole("button", { name: "Start Game" }).click();
    await expect(guestPage.getByText(riddle.clues[0])).toBeVisible();
    await expect(crowdPage.getByText(riddle.clues[0])).toBeVisible();
    await expect(crowdPage.getByRole("button", { name: "Submit Answer" })).toHaveCount(0);
    await expect(page.getByText(riddle.clues[1])).toHaveCount(0);
    await expect(crowdPage.getByText(riddle.answer, { exact: true })).toHaveCount(0);
    await guestPage.getByLabel("Your guess").fill("iron");
    await guestPage.getByText("Round 1 of 5").click();
    expect(submissions).toBe(0);
    await guestPage.getByRole("button", { name: "Submit Answer" }).click();
    await expect(guestPage.getByText("Correct · +3 points.", { exact: false })).toBeVisible();
    await guestPage.reload();
    await expect(guestPage.getByText("Correct · +3 points.", { exact: false })).toBeVisible();
    expect(await guestPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      await guestPage.evaluate(() => window.innerWidth));
    await page.getByLabel("Your guess").fill("iron");
    await page.getByRole("button", { name: "Submit Answer" }).click();
    await expect(crowdPage.getByRole("heading", { name: riddle.answer })).toBeVisible();
    await page.getByRole("button", { name: "Show Leaderboard" }).click();
    await expect(guestPage.getByRole("heading", { name: "Leaderboard" })).toBeVisible();
    await page.getByRole("button", { name: "Host Menu" }).click();
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "End Game" }).click();
    await expect(crowdPage.getByRole("heading", { name: "The host ended this game." })).toBeVisible();
  } finally {
    await guestContext.close();
    await viewerContext.close();
  }
});
