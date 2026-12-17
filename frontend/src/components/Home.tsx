import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { listPairs, type StoredPair } from "../lib/keystore";
import { Avatar, Notice, errText } from "./fields";
import { ChatPanel } from "./ChatPanel";
import { MlkemPanel } from "./MlkemPanel";
import { IconChat, IconKey, IconLogout, Logo } from "./Icons";
import { displayName } from "../lib/names";
import { connectRealtime } from "../lib/socket";
import { isUnread, loadSeen } from "../lib/seen";

type Tab = "mlkem" | "chat";

type Republish = { variant: StoredPair["variant"]; ek: string };

/** Si le serveur n'a pas de clé publique mais que le navigateur en a une, renvoie la dernière pour la proposer. */
async function findRepublish(username: string): Promise<Republish | null> {
  try {
    const me = await api.me();
    if (me.hasPublicKey) return null;
    const pairs = await listPairs(username);
    return pairs.length > 0 ? { variant: pairs[0].variant, ek: pairs[0].ek } : null;
  } catch {
    return null;
  }
}

export function Home({ username, onLogout }: { username: string; onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>("mlkem");
  const [republish, setRepublish] = useState<Republish | null>(null);
  const [republishError, setRepublishError] = useState<string | null>(null);

  const [unread, setUnread] = useState(false);

  useEffect(() => {
    void findRepublish(username).then(setRepublish);
  }, [username]);

  /** Recalcule s'il existe une discussion avec un message non lu. */
  const checkUnread = useCallback(async () => {
    try {
      const seen = loadSeen(username);
      const list = await api.conversations();
      setUnread(list.some((c) => isUnread(c, username, seen)));
    } catch {
      // Sans réseau, l'indicateur garde son état précédent.
    }
  }, [username]);

  // Au retour sur l'onglet ML-KEM, l'état « lu » a pu changer dans les Discussions.
  useEffect(() => {
    if (tab !== "chat") void checkUnread();
  }, [tab, checkUnread]);

  useEffect(() => {
    const socket = connectRealtime({ onChange: () => void checkUnread() });
    return () => {
      socket?.disconnect();
    };
  }, [checkUnread]);

  async function doRepublish() {
    if (!republish) return;
    try {
      await api.publishKey(republish.variant, republish.ek);
      setRepublish(null);
      setRepublishError(null);
    } catch (err) {
      setRepublishError(errText(err));
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <Logo size={30} />
          <span>ML-KEM Chat</span>
        </div>

        <nav className="tabs" aria-label="Sections">
          <button className={`tab ${tab === "mlkem" ? "is-active" : ""}`} aria-current={tab === "mlkem" ? "page" : undefined} onClick={() => setTab("mlkem")}>
            <IconKey size={17} />
            <span>ML-KEM</span>
          </button>
          <button className={`tab ${tab === "chat" ? "is-active" : ""}`} aria-current={tab === "chat" ? "page" : undefined} onClick={() => setTab("chat")}>
            <IconChat size={17} />
            <span>Discussions</span>
            {unread && tab !== "chat" && <span className="tab-dot" role="status" aria-label="Nouveaux messages" />}
          </button>
        </nav>

        <div className="topbar-end">
          <div className="me">
            <Avatar name={username} size={32} />
            <span>{displayName(username)}</span>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onLogout} title="Se déconnecter" aria-label="Se déconnecter">
            <IconLogout size={18} />
          </button>
        </div>
      </header>

      <main className="content">
        {republish && (
          <div className="banner">
            <Notice
              kind={republishError ? "error" : "info"}
              text={republishError ?? "Votre clé publique n'est plus publiée sur le serveur : vos contacts ne peuvent pas vous envoyer de secret."}
              action={{ label: "Republier ma clé", onClick: doRepublish }}
              onClose={() => setRepublish(null)}
            />
          </div>
        )}
        {tab === "mlkem" ? <MlkemPanel username={username} onOpenChats={() => setTab("chat")} /> : <ChatPanel username={username} />}
      </main>
    </div>
  );
}
