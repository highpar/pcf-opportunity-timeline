import * as React from "react";
import { makeStyles, tokens, Text, Avatar } from "@fluentui/react-components";
import { TimelineEvent, EventType } from "../types";
import { palette } from "../theme";

const useStyles = makeStyles({
  root: {
    display: "flex",
    gap: tokens.spacingHorizontalM,
    alignItems: "flex-start",
  },
  avatar: { flexShrink: 0, marginTop: "2px" },
  // The observation sits in a rounded "speech bubble" box.
  bubble: {
    flexGrow: 1,
    minWidth: 0,
    backgroundColor: "#ffffff",
    border: `1px solid ${palette.cinza2}`,
    borderRadius: tokens.borderRadiusXLarge,
    padding: tokens.spacingHorizontalL,
    boxShadow: tokens.shadow4,
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
  },
  bubbleTransition: {
    borderLeft: `4px solid ${palette.amareloOuro}`,
    backgroundColor: palette.cinzaPalha,
  },
  meta: { color: palette.azul3, fontSize: "14px" },
  transition: {
    color: palette.amareloOuro,
    fontWeight: 600,
    fontSize: "18px",
  },
  text: {
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    color: palette.azulHigh,
    fontSize: "16px",
    lineHeight: "22px",
  },
});

function formatDateTime(d: Date): string {
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const EventItem: React.FC<{
  event: TimelineEvent;
  photoUrl?: string;
}> = ({ event, photoUrl }) => {
  const styles = useStyles();
  const isTransition = event.eventType === EventType.StageTransition;

  return (
    <div className={styles.root}>
      <Avatar
        className={styles.avatar}
        size={40}
        name={event.createdByName || undefined}
        image={photoUrl ? { src: photoUrl } : undefined}
      />
      <div
        className={
          isTransition
            ? `${styles.bubble} ${styles.bubbleTransition}`
            : styles.bubble
        }
      >
        <Text className={styles.meta}>
          {event.createdByName || "—"} · {formatDateTime(event.createdOn)}
        </Text>
        {isTransition ? (
          <Text className={styles.transition}>
            {(event.previousStageName ?? "—") + " → " + (event.stageName ?? "—")}
          </Text>
        ) : (
          <Text className={styles.text}>{event.text ?? event.name}</Text>
        )}
      </div>
    </div>
  );
};
