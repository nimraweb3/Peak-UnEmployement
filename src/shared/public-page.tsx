import { RoomDeck } from "./RoomDeck";
import { useState, type ReactNode, type MouseEvent } from "react";
import { ThemeControl } from "./ThemeControl";
import { Brand } from "./brand";
import { industries, nickname } from "./config";
import { roomNames } from "./rooms";
export { roomNames, roomDescriptions } from "./rooms";
import { roomDescriptions, copy } from "./copy";
export function GuestPlaceholder() {
  return (
    <div className="feed-loading" role="status">
      <div className="feed-skeleton" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div className="skeleton-message" key={i}>
            <i />
            <div>
              <b />
              <span />
              <span />
            </div>
          </div>
        ))}
      </div>
      <p>{copy.chat.loading}</p>
    </div>
  );
}
export function PublicPage({
  slug = "lounge",
  chat,
  member = false,
  onJoin,
  onRoom,
  onTheme,
  theme = "light",
}: {
  slug?: string;
  chat?: ReactNode;
  member?: boolean;
  onJoin?: () => void;
  onRoom?: (slug: string) => void;
  onTheme?: (value: string) => void;
  theme?: string;
}) {
  const [alias, setAlias] = useState("LateCoffee_91");
  const [identityVersion, setIdentityVersion] = useState(0);
  const room = roomNames[slug] || roomNames.lounge;
  const joinHref =
    "/join?returnTo=" +
    encodeURIComponent(slug === "lounge" ? "/" : "/rooms/" + slug);
  const join = (e: MouseEvent<HTMLAnchorElement>) => {
    if (onJoin) {
      e.preventDefault();
      onJoin();
    }
  };
  const changeRoom = (e: MouseEvent<HTMLAnchorElement>, next: string) => {
    e.currentTarget.closest("details")?.removeAttribute("open");
    if (onRoom) {
      e.preventDefault();
      onRoom(next);
    }
  };
  return (
    <div className="after-hours">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="ah-header">
        <a href="/" aria-label="Peak Unemployment home">
          <Brand />
        </a>
        <nav aria-label="Main navigation">
          <a href="#rooms">Explore rooms</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <div className="ah-header-actions">
          <ThemeControl value={theme} onChange={onTheme} />
          <a
            className="ah-signin"
            href={
              member
                ? "/app/messages"
                : "/auth?returnTo=" +
                  encodeURIComponent(
                    slug === "lounge" ? "/app/lounge" : "/rooms/" + slug,
                  )
            }
          >
            {member ? "Your inbox" : "Sign in"}
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </header>
      <main id="main-content">
        <section
          className="ah-arrival"
          aria-label="Peak Unemployment community"
        >
          <div className="ah-intro">
            <div className="ah-kicker">
              <span className="ah-small-mark" aria-hidden="true">
                ↳
              </span>{" "}
              The group chat between jobs
            </div>
            <h1>
              Currently
              <br />
              unemployed.
              <br />
              <span>Currently online.</span>
            </h1>
            <p className="ah-lede">
              Swap interview stories, ask for advice, or just listen in. No real
              name needed.
            </p>
            <div className="ah-actions">
              <a
                className="button button-primary"
                href={member ? "/app/lounge" : joinHref}
                onClick={member ? undefined : join}
              >
                {member ? "Back to the lounge" : "Join anonymously"}
                <span aria-hidden="true">↗</span>
              </a>
              <a href="#public-room-title" className="ah-text-link">
                Read the room <span aria-hidden="true">↓</span>
              </a>
            </div>
            <svg
              className="coffee-break"
              viewBox="0 0 410 150"
              aria-hidden="true"
              fill="none"
              stroke="#183930"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="201" cy="80" r="69" fill="#ffcf65" stroke="none" />
              <path d="M20 136h369" stroke="currentColor" />
              <path
                d="M145 124C94 134 42 121 57 98s52 9 31 10"
                strokeWidth="21"
              />
              <path
                d="M145 124C94 134 42 121 57 98s52 9 31 10"
                strokeWidth="15"
                stroke="#f48a4b"
              />
              <path
                fill="#f48a4b"
                d="M112 134c-6-45 30-87 92-60l9-45 28 25 31-22 4 50c5 34-16 53-49 53Z"
              />
              <path
                d="m143 81 7 13m4-18 6 11m68-32 3 9m7-9 1 9m8-9-1 9"
                strokeWidth="6"
              />
              <path d="M218 81q7 9 14 0m21 0q7 9 13 0m-27 8 4 3 4-3Zm-6 6q-4 6-10 1m10-1q5 6 10 1m-35-5-18-3m18 9-16 3m67-9 18-3m-18 9 16 4" />
              <path
                fill="#fff9eb"
                d="M176 135c0-24 34-24 34 0Zm76 0c0-24 34-24 34 0Z"
              />
              <path fill="#236f59" d="M191 128h67l-6 8H105L87 66h89Z" />
              <path
                d="M135 90q-12-10-12 2 0 7 16 15 11-12 8-18-5-7-12 1"
                fill="#fff9eb"
              />
              <path d="M348 102c27-10 24 23-4 19" strokeWidth="6" />
              <path fill="#fff9eb" d="M301 94h50l-6 41h-38Z" />
              <path d="M318 112q8 10 16 0" />
              <path
                className="steam"
                stroke="currentColor"
                d="M317 81c-16-16 15-15 0-32m16 32c-12-12 12-13 2-23"
              />
              <path
                stroke="currentColor"
                d="M63 40v20m-10-10h20m300 15v12m-6-6h12M152 32l-7-13m16 8 2-15"
              />
            </svg>
          </div>
          <section
            className="home-chat ah-conversation"
            aria-labelledby="public-room-title"
          >
            <div className="ah-chat-label">
              <span>
                <i aria-hidden="true" /> The conversation
              </span>
              <a href="/community-guidelines">House rules ↗</a>
            </div>
            <header className="public-room-header">
              <div className="ah-room-symbol" aria-hidden="true">
                #
              </div>
              <div>
                <h2 id="public-room-title">{room}</h2>
                <p>{roomDescriptions[slug]}</p>
              </div>
            </header>
            <div className="room-strip">
              <nav aria-label="Quick rooms">
                {[
                  ["lounge", "Lounge"],
                  ["tech", "Tech"],
                  ["design", "Design"],
                ].map(([id, label]) => (
                  <a
                    key={id}
                    href={id === "lounge" ? "/" : "/rooms/" + id}
                    aria-current={slug === id ? "page" : undefined}
                    onClick={(e) => changeRoom(e, id)}
                  >
                    {label}
                  </a>
                ))}
              </nav>
              <details className="ah-room-switcher">
                <summary>
                  All rooms <span aria-hidden="true">⌄</span>
                </summary>
                <nav aria-label="Public chatrooms">
                  {[
                    { slug: "lounge", name: "The main lounge" },
                    ...industries,
                  ].map((r) => (
                    <a
                      key={r.slug}
                      href={r.slug === "lounge" ? "/" : "/rooms/" + r.slug}
                      aria-current={slug === r.slug ? "page" : undefined}
                      onClick={(e) => changeRoom(e, r.slug)}
                    >
                      <span aria-hidden="true">#</span>
                      {r.name}
                      {slug === r.slug && <span aria-hidden="true">✓</span>}
                    </a>
                  ))}
                </nav>
              </details>
            </div>
            <div className="public-chat-content" data-nosnippet="">
              {chat || (
                <>
                  {slug === "lounge" &&
                  import.meta.env.VITE_HOMEPAGE_CHAT_MODE !== "live" ? (
                    <div className="conversation-demo">
                      <span className="eyebrow">
                        SEE HOW IT WORKS — DEMO · NOT LIVE MESSAGES
                      </span>
                      <h3>See how the conversation works.</h3>
                      <p>
                        A fictional conversation you can play when the page
                        finishes loading.
                      </p>
                    </div>
                  ) : (
                    <GuestPlaceholder />
                  )}
                  <div className="guest-composer">
                    <span>Join to say something</span>
                    <a
                      className="button button-primary"
                      href={joinHref}
                      onClick={join}
                    >
                      Join in
                    </a>
                  </div>
                  <p className="public-disclosure">
                    Public room · Anyone can read. Members can reply.
                  </p>
                </>
              )}
            </div>
          </section>
        </section>
        <section
          className="ah-community reveal-section"
          aria-label="About the community"
        >
          <span className="ah-section-label">
            You don’t have to make it sound good.
          </span>
          <h2>
            Some days you need advice.
            <br />
            Some days you just <span>need to complain.</span>
          </h2>
          <p>Both are welcome. So is talking about something else entirely.</p>
          <div className="ah-community-note" data-depth="-14">
            <span aria-hidden="true">↳</span> No introductions
            <br />
            that sound like a pitch.
          </div>
        </section>
        <section className="ah-discovery reveal-section" id="rooms">
          <div className="ah-section-heading">
            <div>
              <span className="ah-section-label">
                A room for whatever’s on your mind
              </span>
              <h2>
                Find your corner<span>.</span>
              </h2>
            </div>
            <p>Different industries. Surprisingly similar problems.</p>
          </div>
          <RoomDeck
            member={member}
            onRoom={
              onRoom
                ? (next) => {
                    onRoom(next);
                    document
                      .getElementById("public-room-title")
                      ?.scrollIntoView({ block: "center" });
                  }
                : undefined
            }
          />
        </section>
        <section
          className="ah-identity reveal-section"
          aria-labelledby="identity-title"
          id="how-it-works"
        >
          <div className="ah-identity-copy">
            <span className="ah-section-label">
              Your name here is up to you
            </span>
            <h2 id="identity-title">
              No introductions
              <br />
              <span>required.</span>
            </h2>
            <p>
              Pick a nickname and join a conversation. Share as much or as
              little about yourself as you like.
            </p>
            <ul>
              <li>Your email never appears on your public profile.</li>
              <li>Private message requests start off.</li>
              <li>You decide which private chats to accept.</li>
            </ul>
            <a href="/privacy" className="ah-text-link">
              The details on privacy ↗
            </a>
          </div>
          <div className="ah-identity-stage" data-tilt="">
            <div className="ah-identity-underlay" aria-hidden="true" />
            <div
              className={"ah-identity-card identity-" + (identityVersion % 3)}
            >
              <span className="ah-card-label">Hello, I’m</span>
              <div className="ah-avatar-sculpture" aria-hidden="true">
                <span />
                <i />
                <b />
              </div>
              <strong aria-live="polite">{alias}</strong>
              <span className="ah-card-caption">
                Nickname preview · no account created
              </span>
              <button
                className="button button-outline"
                onClick={() => {
                  setAlias(nickname());
                  setIdentityVersion((v) => v + 1);
                }}
              >
                ↻ Try another
              </button>
            </div>
          </div>
        </section>
        <section className="ah-invitation">
          <div>
            <span className="ah-section-label">
              Your first message can be just a hello.
            </span>
            <h2>Still here? Come say hi.</h2>
          </div>
          <a
            className="button button-primary"
            href={member ? "/app/lounge" : joinHref}
            onClick={member ? undefined : join}
          >
            {member ? "Open your lounge" : "Join anonymously"}
            <span aria-hidden="true">↗</span>
          </a>
        </section>
      </main>
      <footer className="ah-footer">
        <a href="/" aria-label="Peak Unemployment home">
          <Brand />
        </a>
        <span>The group chat between jobs.</span>
        <nav aria-label="Footer navigation">
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
          <a href="/community-guidelines">Community guidelines</a>
        </nav>
      </footer>
    </div>
  );
}
