import type { Message, ReplyReference } from "../../../shared/types";
import { Modal } from "../ui/dialog";
import { MessageBubble } from "./MessageBubble";
import { EmojiPicker, reactionLabels } from "./EmojiPicker";
import { profileMediaUrl } from "../../lib/media";
import { copy } from "../../../shared/copy";
import { useMessageAnnouncement } from "../../hooks/useMessageAnnouncement";
import { useState, useRef, useLayoutEffect, useEffect } from "react";
import {
  ArrowDown,
  Copy,
  Reply,
  Send,
  MoreHorizontal,
  Trash2,
  SmilePlus,
  RotateCcw,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useMessages } from "../../hooks/useMessages";
import { useSession } from "../../contexts/session";
import { usePreferences } from "../../contexts/preferences";
import { api } from "../../lib/api";
import { timeLabel } from "../../lib/utils";
import { Button } from "../ui/button";
import { Avatar, Empty, ErrorState, Loading } from "../common";
import { PersonDialog } from "../profile/PersonDialog";
import { motion } from "motion/react";
type Pending = {
  client_id: string;
  content: string;
  failed: boolean;
  reply_to_message_id?: string | null;
};
type ChatProps = {
  id: string;
  kind: "rooms" | "conversations";
  title: string;
  closed?: boolean;
  focusMessageId?: string;
};
export function ChatPanel(props: ChatProps) {
  const { profile } = useSession();
  return (
    <ChatContent
      key={`${profile?.id || "guest"}:${props.kind}:${props.id}`}
      {...props}
    />
  );
}
function ChatContent({
  id,
  kind,
  title,
  closed = false,
  focusMessageId,
}: ChatProps) {
  const { profile } = useSession();
  const { reduced, announcements } = usePreferences();
  const qc = useQueryClient();
  const query = useMessages(kind, id);
  const [content, setContent] = useState(
    () => qc.getQueryData<string>(["draft", profile?.id, kind, id]) || "",
  );
  useEffect(() => {
    // Memory only: the session provider clears this cache when identity changes.
    qc.setQueryData(["draft", profile?.id, kind, id], content);
  }, [content, id, kind, profile?.id, qc]);
  const [replyTarget, setReplyTarget] = useState<ReplyReference | null>(null);
  const [contextMessage, setContextMessage] = useState<Message | null>(null);
  const [contextError, setContextError] = useState("");
  const handledFocus = useRef("");
  async function openContext(mid: string) {
    const el = document.getElementById("message-" + mid);
    if (el) {
      el.scrollIntoView({
        block: "center",
        behavior: reduced ? "instant" : "smooth",
      });
      el.focus({ preventScroll: true });
      return;
    }
    try {
      setContextMessage(await api<Message>(`/${kind}/${id}/messages/${mid}`));
    } catch {
      setContextError("This message is no longer available to you.");
    }
  }
  useEffect(() => {
    if (
      !focusMessageId ||
      handledFocus.current === focusMessageId ||
      query.isLoading
    )
      return;
    handledFocus.current = focusMessageId;
    const controller = new AbortController();
    const el = document.getElementById("message-" + focusMessageId);
    if (el) {
      el.scrollIntoView({ block: "center" });
      el.focus({ preventScroll: true });
    } else
      void api<Message>(
        `/${kind}/${id}/messages/${encodeURIComponent(focusMessageId)}`,
        "GET",
        undefined,
        controller.signal,
      )
        .then(setContextMessage)
        .catch(() => {
          if (!controller.signal.aborted)
            setContextError("This message is no longer available to you.");
        });
    return () => controller.abort();
  }, [focusMessageId, id, kind, query.isLoading]);
  const input = useRef<HTMLTextAreaElement>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [pending, setPending] = useState<Pending[]>([]);
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const [unseen, setUnseen] = useState(false);
  const [person, setPerson] = useState<{
    id: string;
    messageId?: string;
  } | null>(null);
  const [actionMenu, setActionMenu] = useState<string | null>(null);
  const [reactionMenu, setReactionMenu] = useState<string | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  const previousLast = useRef("");
  const olderHeight = useRef<{ height: number; pages: number } | null>(null);
  const [atBottom, setAtBottom] = useState(true);
  const lastRow = query.messages.at(-1);
  const latestMessage = lastRow?.id;
  const announcement = useMessageAnnouncement(
    lastRow ? `${lastRow.created_at}:${lastRow.id}` : "",
    lastRow?.profiles?.username || "a member",
    !query.isLoading && !query.error,
    announcements,
  );
  useEffect(() => {
    if (kind !== "conversations" || !latestMessage || !atBottom) return;
    const mark = () => {
      if (document.hidden) return;
      void api(`/conversations/${id}`, "PATCH", { action: "read" })
        .then(() => qc.invalidateQueries({ queryKey: ["conversations"] }))
        .catch(() => {});
    };
    const timer = setTimeout(mark, 500);
    document.addEventListener("visibilitychange", mark);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", mark);
    };
  }, [kind, id, latestMessage, atBottom, qc]);
  useLayoutEffect(() => {
    const el = scroll.current;
    if (!el) return;
    if (olderHeight.current !== null) {
      if ((query.data?.pages.length || 0) > olderHeight.current.pages) {
        el.scrollTop += el.scrollHeight - olderHeight.current.height;
        olderHeight.current = null;
      } else if (query.isFetchNextPageError) olderHeight.current = null;
      return;
    }
    const last = query.messages.at(-1)?.id || "";
    if (last !== previousLast.current) {
      if (nearBottom.current) el.scrollTop = el.scrollHeight;
      else if (previousLast.current) setUnseen(true);
      previousLast.current = last;
    }
  }, [query.messages, query.data, query.isFetchNextPageError]);
  async function send(item?: Pending) {
    if (sendingRef.current || closed) return;
    const text = (item?.content || content).trim();
    if (!text || text.length > 1000) return;
    const row = item || {
      client_id: crypto.randomUUID(),
      content: text,
      failed: false,
      reply_to_message_id: replyTarget?.id || null,
    };
    sendingRef.current = true;
    setSending(true);
    if (!item) {
      setPending((p) => [...p, row]);
      setContent("");
      setReplyTarget(null);
    } else
      setPending((p) =>
        p.map((x) =>
          x.client_id === row.client_id ? { ...x, failed: false } : x,
        ),
      );
    try {
      await api(`/${kind}/${id}/messages`, "POST", {
        content: row.content,
        client_id: row.client_id,
        ...(row.reply_to_message_id
          ? { reply_to_message_id: row.reply_to_message_id }
          : {}),
      });
      await qc.invalidateQueries({ queryKey: ["messages", kind, id] });
      setPending((p) => p.filter((x) => x.client_id !== row.client_id));
      nearBottom.current = true;
      if (scroll.current)
        scroll.current.scrollTop = scroll.current.scrollHeight;
    } catch (e) {
      setPending((p) =>
        p.map((x) =>
          x.client_id === row.client_id ? { ...x, failed: true } : x,
        ),
      );
      toast.error((e as Error).message);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }
  async function remove(mid: string) {
    try {
      await api(`/messages/${mid}`, "DELETE");
      await qc.invalidateQueries({ queryKey: ["messages", kind, id] });
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  async function react(mid: string, emoji: string, active: boolean) {
    try {
      await api(`/messages/${mid}/reactions`, active ? "DELETE" : "POST", {
        emoji,
      });
      setReactionMenu(null);
      await qc.invalidateQueries({ queryKey: ["messages", kind, id] });
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  return (
    <div
      className={`chat-panel ${kind === "conversations" ? "chat-private" : ""}`}
    >
      <div className="chat-connection">
        <span
          className={
            query.connection === "Live" ? "status-dot" : "status-dot amber"
          }
        />
        {query.connection === "Live"
          ? "Connected to the conversation"
          : query.connection === "Offline"
            ? "You’re offline. Messages will need retrying."
            : query.connection === "Reconnecting"
              ? "Connection lost. Trying to get you back."
              : `${query.connection}…`}
        <span>Reactions refresh every 10s</span>
      </div>
      <div
        className="message-scroll"
        ref={scroll}
        onScroll={() => {
          const el = scroll.current;
          if (el) {
            nearBottom.current =
              el.scrollHeight - el.scrollTop - el.clientHeight < 120;
            setAtBottom(nearBottom.current);
            if (nearBottom.current) setUnseen(false);
          }
        }}
        aria-label={`${title} messages`}
        role="region"
        tabIndex={0}
      >
        {query.hasNextPage && (
          <Button
            variant="ghost"
            size="sm"
            className="load-older"
            disabled={query.isFetchingNextPage}
            onClick={() => {
              olderHeight.current = {
                height: scroll.current?.scrollHeight || 0,
                pages: query.data?.pages.length || 0,
              };
              void query.fetchNextPage();
            }}
          >
            {query.isFetchingNextPage ? "Loading…" : "Load older messages"}
          </Button>
        )}
        {query.isLoading ? (
          <Loading />
        ) : query.error && query.messages.length === 0 ? (
          <ErrorState error={query.error} retry={() => void query.refetch()} />
        ) : query.messages.length === 0 ? (
          <Empty
            title={copy.chat.empty}
            description="A question, a small win, or whatever’s on your mind."
          />
        ) : null}
        {query.error && query.messages.length > 0 && (
          <p className="notice" role="status">
            Couldn’t refresh. Showing previously loaded messages.{" "}
            <button
              type="button"
              className="text-link"
              onClick={() => void query.refetch()}
            >
              Try again
            </button>
          </p>
        )}
        {query.messages.map((message, index) => {
          const previous = query.messages[index - 1];
          const grouped =
            !!previous &&
            previous.sender_id === message.sender_id &&
            !message.reply_to_message_id &&
            !previous.deleted_at &&
            new Date(message.created_at).getTime() -
              new Date(previous.created_at).getTime() <
              300000;
          const own = message.sender_id === profile?.id;
          const reactions = message.reactions || [];
          const emojis = [...new Set(reactions.map((r) => r.emoji))];
          return (
            <motion.article
              initial={reduced ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              className={`message ${own ? "message-own" : ""} ${grouped ? "message-grouped" : ""}`}
              id={"message-" + message.id}
              tabIndex={-1}
              key={message.id}
            >
              <button
                className="avatar-button"
                aria-label={`View ${message.profiles?.username || "anonymous"} profile`}
                onClick={() => setPerson({ id: message.sender_id })}
              >
                <Avatar
                  seed={message.profiles?.avatar_seed}
                  imageSrc={profileMediaUrl(
                    message.profiles?.profile_details?.avatar_path,
                  )}
                  name={message.profiles?.username}
                />
              </button>
              <div className="message-body">
                <div className="message-meta">
                  <button onClick={() => setPerson({ id: message.sender_id })}>
                    {message.profiles?.username || "Anonymous"}
                  </button>
                  {own && <span className="you-tag">you</span>}
                  <time dateTime={message.created_at}>
                    {timeLabel(message.created_at)}
                  </time>
                </div>
                {message.reply_to_message_id && (
                  <button
                    type="button"
                    className="reply-reference"
                    onClick={() =>
                      void openContext(message.reply_to_message_id!)
                    }
                    aria-label="Open original message"
                  >
                    <Reply size={14} />
                    <span>
                      <strong>
                        {message.reply?.profiles?.username ||
                          "Original message"}
                      </strong>
                      <span>
                        {message.reply && !message.reply.deleted_at
                          ? message.reply.content.slice(0, 140)
                          : "Message unavailable"}
                      </span>
                    </span>
                  </button>
                )}
                <MessageBubble deleted={!!message.deleted_at}>
                  {message.content}
                </MessageBubble>
                {!message.deleted_at && (
                  <div className="reactions">
                    {emojis.map((emoji) => {
                      const active = reactions.some(
                        (r) => r.user_id === profile?.id && r.emoji === emoji,
                      );
                      return (
                        <button
                          key={emoji}
                          className={`reaction ${active ? "reacted" : ""}`}
                          aria-pressed={active}
                          aria-label={`${reactionLabels[emoji] || emoji}: ${reactions.filter((r) => r.emoji === emoji).length} reactions. ${active ? "Remove yours" : "React"}`}
                          onClick={() => void react(message.id, emoji, active)}
                        >
                          {emoji}{" "}
                          {reactions.filter((r) => r.emoji === emoji).length}
                        </button>
                      );
                    })}
                  </div>
                )}
                {reactionMenu === message.id && (
                  <div
                    className="emoji-picker"
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setReactionMenu(null);
                    }}
                    role="group"
                    aria-label="Choose reaction"
                  >
                    {["💜", "😂", "🫂", "🎉", "🔥"].map((emoji) => (
                      <button
                        key={emoji}
                        aria-label={`React with ${reactionLabels[emoji] || emoji}`}
                        onClick={() =>
                          void react(
                            message.id,
                            emoji,
                            reactions.some(
                              (r) =>
                                r.user_id === profile?.id && r.emoji === emoji,
                            ),
                          )
                        }
                      >
                        {emoji}
                      </button>
                    ))}
                    <button
                      onClick={() => setReactionMenu(null)}
                      aria-label="Close reactions"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
              {!message.deleted_at && (
                <div
                  className="message-actions"
                  data-open={actionMenu === message.id}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setActionMenu(null);
                      (
                        e.currentTarget.querySelector(
                          ".action-menu-trigger",
                        ) as HTMLButtonElement
                      )?.focus();
                    }
                  }}
                  role="group"
                  aria-label="Message actions"
                >
                  <button
                    type="button"
                    className="icon-button action-menu-trigger"
                    aria-label="Open message actions"
                    aria-expanded={actionMenu === message.id}
                    onClick={() =>
                      setActionMenu(
                        actionMenu === message.id ? null : message.id,
                      )
                    }
                  >
                    <MoreHorizontal size={18} />
                  </button>
                  <div className="message-action-buttons">
                    <button
                      className="icon-button"
                      aria-label="Copy message"
                      onClick={() => {
                        void navigator.clipboard
                          .writeText(message.content)
                          .then(() => toast.success("Message copied."))
                          .catch(() =>
                            toast.error(
                              "Could not copy. Select the message text instead.",
                            ),
                          );
                      }}
                    >
                      <Copy size={15} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label="Reply to message"
                      disabled={closed}
                      onClick={() => {
                        setReplyTarget({
                          id: message.id,
                          content: message.content,
                          deleted_at: message.deleted_at,
                          sender_id: message.sender_id,
                          profiles: message.profiles,
                        });
                        input.current?.focus();
                      }}
                    >
                      <Reply size={15} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label="Add reaction"
                      onClick={() =>
                        setReactionMenu(
                          reactionMenu === message.id ? null : message.id,
                        )
                      }
                    >
                      <SmilePlus size={15} />
                    </button>
                    {own ? (
                      <button
                        className="icon-button"
                        aria-label="Delete message"
                        onClick={() => void remove(message.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    ) : (
                      <button
                        className="icon-button"
                        aria-label="Report or block sender"
                        onClick={() =>
                          setPerson({
                            id: message.sender_id,
                            messageId: message.id,
                          })
                        }
                      >
                        <MoreHorizontal size={17} />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </motion.article>
          );
        })}
        {pending
          .filter(
            (p) => !query.messages.some((m) => m.client_id === p.client_id),
          )
          .map((item) => (
            <div className="pending-message" key={item.client_id}>
              <p>{item.content}</p>
              <small>
                {item.failed ? copy.chat.failed : copy.chat.sending}
              </small>
              {item.failed && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={sending}
                    onClick={() => void send(item)}
                  >
                    <RotateCcw size={14} />
                    Retry
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setContent(item.content);
                      setPending((p) =>
                        p.filter((x) => x.client_id !== item.client_id),
                      );
                    }}
                  >
                    Edit
                  </Button>
                </>
              )}
            </div>
          ))}
      </div>
      {unseen && (
        <button
          className="new-messages"
          onClick={() => {
            if (scroll.current)
              scroll.current.scrollTop = scroll.current.scrollHeight;
            setUnseen(false);
            nearBottom.current = true;
          }}
        >
          New messages <ArrowDown size={15} />
        </button>
      )}
      <div
        className="sr-only"
        role="status"
        aria-live={announcements ? "polite" : "off"}
      >
        <span key={announcement.key}>
          {announcement.text}
          {announcement.text && unseen
            ? " Use the new messages button to read it."
            : ""}
        </span>
      </div>
      {replyTarget && (
        <div className="reply-preview">
          <Reply size={18} />
          <div>
            <strong>
              Replying to {replyTarget.profiles?.username || "Anonymous"}
            </strong>
            <p>{replyTarget.content.slice(0, 140)}</p>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Cancel reply"
            onClick={() => {
              setReplyTarget(null);
              input.current?.focus();
            }}
          >
            ×
          </button>
        </div>
      )}
      <Modal
        open={!!contextMessage || !!contextError}
        onOpenChange={() => {
          setContextMessage(null);
          setContextError("");
        }}
        title="Original message"
        description="Only messages you can access appear here."
      >
        {contextError ? (
          <p role="status">{contextError}</p>
        ) : (
          contextMessage && (
            <>
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setPerson({ id: contextMessage.sender_id });
                  setContextMessage(null);
                }}
              >
                {contextMessage.profiles?.username || "Anonymous"}
              </button>
              <MessageBubble deleted={!!contextMessage.deleted_at}>
                {contextMessage.content}
              </MessageBubble>
            </>
          )
        )}
      </Modal>
      <form
        className="composer-area"
        onKeyDown={(e) => {
          if (e.key === "Escape" && emojiOpen) {
            e.preventDefault();
            setEmojiOpen(false);
            input.current?.focus();
          }
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setEmojiOpen(false);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        {emojiOpen && !closed && (
          <EmojiPicker
            onClose={() => setEmojiOpen(false)}
            canInsert={(emoji) =>
              content.length -
                ((input.current?.selectionEnd ?? content.length) -
                  (input.current?.selectionStart ?? content.length)) +
                emoji.length <=
              1000
            }
            onSelect={(emoji) => {
              const start = input.current?.selectionStart ?? content.length;
              const end = input.current?.selectionEnd ?? content.length;
              const next = content.slice(0, start) + emoji + content.slice(end);
              if (next.length > 1000) return;
              setContent(next);
              setEmojiOpen(false);
              requestAnimationFrame(() => {
                input.current?.focus();
                input.current?.setSelectionRange(
                  start + emoji.length,
                  start + emoji.length,
                );
              });
            }}
          />
        )}
        <div className="composer">
          <textarea
            ref={input}
            aria-label="Message"
            placeholder={
              closed ? "This conversation is closed." : copy.chat.composer
            }
            value={content}
            maxLength={1000}
            rows={1}
            disabled={closed}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                void send();
              }
            }}
          />
          <button
            className="icon-button composer-emoji-toggle"
            type="button"
            aria-label="Add emoji"
            aria-expanded={emojiOpen}
            disabled={closed}
            onClick={() => setEmojiOpen((v) => !v)}
          >
            <SmilePlus size={20} />
          </button>
          <Button
            size="icon"
            type="submit"
            disabled={closed || sending || !content.trim()}
            aria-label="Send message"
          >
            <Send size={19} />
          </Button>
        </div>
        <div className="composer-footer">
          <span>↵ to send · shift + ↵ for a new line</span>
          <span>
            {content.length > 800
              ? `${content.length}/1000`
              : kind === "rooms"
                ? "Public posts are visible to visitors."
                : "Private conversation"}
          </span>
        </div>
      </form>
      {person && (
        <PersonDialog
          id={person.id}
          messageId={person.messageId}
          onClose={() => setPerson(null)}
        />
      )}
    </div>
  );
}
