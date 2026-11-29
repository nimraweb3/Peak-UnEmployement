import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  motion,
  useMotionValue,
  useTransform,
  useReducedMotion,
  animate,
} from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  List,
  Layers,
} from "lucide-react";
import { industries } from "./config";
import { roomDescriptions } from "./copy";
import { requestJson } from "../react-app/lib/transport";

function RoomPeek({ slug }: { slug: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [peek, setPeek] = useState<{
    content: string;
    username: string;
  } | null>(null);
  const [status, setStatus] = useState(
    "Open the room to see the conversation.",
  );
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    });
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    const base = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
    void requestJson<{
      items: {
        content: string;
        deleted_at: string | null;
        created_at: string;
        author: { username: string };
      }[];
    }>(`${base}/api/public/rooms/${slug}/messages`, {
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return;
        const recent = data.items
          .filter((m) => !m.deleted_at)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
        if (recent)
          setPeek({
            content: recent.content,
            username: recent.author.username,
          });
        else setStatus("Quiet in here. You could be the first.");
      })
      .catch(() => {
        /* Keep the readable fallback; entering the room offers retry. */
      });
    return () => controller.abort();
  }, [visible, slug]);
  return (
    <div className="deck-peek" ref={root} data-nosnippet="">
      {peek ? (
        <>
          <span>From the conversation · @{peek.username}</span>
          <p>{peek.content}</p>
        </>
      ) : (
        <p>{status}</p>
      )}
    </div>
  );
}

const rooms = [
  { slug: "lounge", name: "The Unemployment Lounge", icon: "✳" },
  ...industries,
];

export function RoomDeck({
  onRoom,
  member = false,
}: {
  onRoom?: (slug: string) => void;
  member?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [list, setList] = useState(false);
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 240], [-9, 9]);
  const dragging = useRef(false);
  const animation = useRef<ReturnType<typeof animate> | null>(null);
  const active = rooms[index];
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("pu-discovery-room");
      const found = rooms.findIndex((r) => r.slug === saved);
      if (found >= 0) setIndex(found);
    } catch {
      /* Discovery also works without storage. */
    }
    setReady(true);
    return () => animation.current?.stop();
  }, []);
  function move(delta: number) {
    const next = (index + delta + rooms.length) % rooms.length;
    setIndex(next);
    try {
      sessionStorage.setItem("pu-discovery-room", rooms[next].slug);
    } catch {
      /* Optional. */
    }
    x.set(0);
  }
  const href = (slug: string) =>
    member
      ? slug === "lounge"
        ? "/app/lounge"
        : `/app/rooms/${slug}`
      : slug === "lounge"
        ? "/"
        : `/rooms/${slug}`;
  function enter(event: MouseEvent<HTMLAnchorElement>, slug: string) {
    if (dragging.current) {
      event.preventDefault();
      return;
    }
    if (onRoom) {
      event.preventDefault();
      onRoom(slug);
    }
  }
  return (
    <div className="room-discovery">
      <div className="deck-toolbar">
        <p>Different rooms. Familiar feelings.</p>
        <button
          className="button button-outline"
          disabled={!ready}
          aria-pressed={list}
          onClick={() => setList(!list)}
        >
          {list ? <Layers size={16} /> : <List size={16} />}
          {list ? "Card view" : "List view"}
        </button>
      </div>
      {list ? (
        <nav className="room-list" aria-label="Industry discovery">
          {rooms.map((room, i) => (
            <a
              href={href(room.slug)}
              key={room.slug}
              onClick={(e) => enter(e, room.slug)}
            >
              <span
                className={`room-list-symbol deck-color-${i % 5}`}
                aria-hidden="true"
              >
                {room.icon}
              </span>
              <span>
                <strong>{room.name}</strong>
                <small>{roomDescriptions[room.slug]}</small>
              </span>
              <ArrowUpRight size={20} />
            </a>
          ))}
        </nav>
      ) : (
        <>
          <div
            className="deck-stage"
            role="region"
            aria-roledescription="carousel"
            aria-label="Discover rooms"
            tabIndex={ready ? 0 : -1}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                move(e.key === "ArrowRight" ? 1 : -1);
              }
            }}
          >
            {[2, 1].map((offset) => (
              <div
                key={offset}
                className={`deck-back deck-back-${offset} deck-color-${(index + offset) % 5}`}
                aria-hidden="true"
              >
                <span>{rooms[(index + offset) % rooms.length].icon}</span>
              </div>
            ))}
            <motion.article
              className={`deck-card deck-color-${index % 5}`}
              style={{ x, rotate: reduced ? 0 : rotate }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.75}
              dragMomentum={false}
              onDragStart={() => {
                animation.current?.stop();
                dragging.current = true;
              }}
              onDragEnd={(_, info) => {
                if (
                  Math.abs(info.offset.x) > 75 ||
                  (Math.abs(info.offset.x) > 20 &&
                    Math.abs(info.velocity.x) > 450)
                )
                  move(info.offset.x < 0 ? 1 : -1);
                else
                  animation.current = animate(x, 0, {
                    type: "spring",
                    stiffness: 320,
                    damping: 28,
                  });
                // The click generated by pointer-up must never enter a room after a drag.
                requestAnimationFrame(() => {
                  dragging.current = false;
                });
              }}
            >
              <div className="deck-card-top">
                <span>PUBLIC ROOM</span>
                <span>
                  {String(index + 1).padStart(2, "0")} / {rooms.length}
                </span>
              </div>
              <div className="deck-art" aria-hidden="true">
                <i />
                <i />
                <span>{active.icon}</span>
              </div>
              <div
                className="deck-card-copy"
                aria-live="polite"
                aria-atomic="true"
              >
                <h3>{active.name}</h3>
                <p>{roomDescriptions[active.slug]}</p>
              </div>
              <a
                className="deck-enter"
                href={href(active.slug)}
                onClick={(e) => enter(e, active.slug)}
                draggable={false}
              >
                {member ? "Enter room" : "Read the room"}
                <ArrowUpRight size={22} />
              </a>
              <RoomPeek key={active.slug} slug={active.slug} />
            </motion.article>
          </div>
          <div className="deck-controls">
            <button
              className="icon-button"
              disabled={!ready}
              aria-label="Previous room"
              onClick={() => move(-1)}
            >
              <ArrowLeft size={20} />
            </button>
            <span>
              Drag to explore <span aria-hidden="true">↔</span>
            </span>
            <button
              className="icon-button"
              disabled={!ready}
              aria-label="Next room"
              onClick={() => move(1)}
            >
              <ArrowRight size={20} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
