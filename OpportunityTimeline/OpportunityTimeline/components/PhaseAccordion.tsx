import * as React from "react";
import {
  Accordion,
  AccordionItem,
  AccordionHeader,
  AccordionPanel,
  CounterBadge,
  Text,
  makeStyles,
  tokens,
} from "@fluentui/react-components";
import { TimelineEvent, BpfStage } from "../types";
import { EventItem } from "./EventItem";
import { palette } from "../theme";

const useStyles = makeStyles({
  header: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalM,
    width: "100%",
  },
  stepCircle: {
    flexShrink: 0,
    width: "26px",
    height: "26px",
    borderRadius: "9999px",
    backgroundColor: palette.azulHigh,
    color: "#ffffff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "13px",
    fontWeight: 700,
  },
  stageName: {
    fontSize: "15px",
    fontWeight: 600,
    color: palette.azulHigh,
    flexGrow: 1,
  },
  item: { marginBottom: tokens.spacingVerticalS },
  panel: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalS,
    paddingTop: tokens.spacingVerticalS,
    paddingBottom: tokens.spacingVerticalS,
  },
  empty: {
    color: palette.azul3,
    fontSize: "13px",
    paddingTop: tokens.spacingVerticalXS,
    paddingBottom: tokens.spacingVerticalXS,
  },
});

interface Props {
  stages: BpfStage[];
  events: TimelineEvent[];
  photos: Map<string, string>;
  currentStageName: string | null;
}

// Snapshot text can vary slightly from the configured BPF names
// (accents/casing/whitespace); normalize before matching.
function normalizeStage(s: string): string {
  return s
    .normalize("NFD")
    .replace(new RegExp("[\\u0300-\\u036f]", "g"), "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export const PhaseAccordion: React.FC<Props> = ({
  stages,
  events,
  photos,
  currentStageName,
}) => {
  const styles = useStyles();

  // Group events by stage, bucketing under the canonical configured name so
  // near-duplicate "phantom" phases don't inflate the list/counters.
  const { ordered, byStage } = React.useMemo(() => {
    const canonical = new Map<string, string>();
    for (const s of stages) canonical.set(normalizeStage(s.name), s.name);

    const byStage = new Map<string, TimelineEvent[]>();
    for (const e of events) {
      const trimmed = e.stageName?.trim();
      let key: string;
      if (!trimmed) key = "(Sem fase)";
      else key = canonical.get(normalizeStage(trimmed)) ?? trimmed;
      const arr = byStage.get(key) ?? [];
      arr.push(e);
      byStage.set(key, arr);
    }
    const ordered = stages.map((s) => s.name);
    for (const key of byStage.keys()) {
      if (!ordered.includes(key)) ordered.push(key);
    }
    return { ordered, byStage };
  }, [stages, events]);

  const defaultOpen =
    currentStageName && ordered.includes(currentStageName)
      ? [currentStageName]
      : ordered.length > 0
      ? [ordered[0]]
      : [];

  return (
    <Accordion multiple collapsible defaultOpenItems={defaultOpen}>
      {ordered.map((stageName, i) => {
        const items = byStage.get(stageName) ?? [];
        return (
          <AccordionItem
            value={stageName}
            key={stageName}
            className={styles.item}
          >
            <AccordionHeader size="medium" expandIconPosition="start">
              <span className={styles.header}>
                <span className={styles.stepCircle}>{i + 1}</span>
                <span className={styles.stageName}>{stageName}</span>
                <CounterBadge
                  count={items.length}
                  size="large"
                  appearance="filled"
                  color={items.length > 0 ? "brand" : "informative"}
                  showZero
                />
              </span>
            </AccordionHeader>
            <AccordionPanel>
              <div className={styles.panel}>
                {items.length === 0 ? (
                  <Text className={styles.empty}>
                    Nenhuma observação nesta fase.
                  </Text>
                ) : (
                  items.map((e) => (
                    <EventItem
                      key={e.id}
                      event={e}
                      photoUrl={photos.get(e.createdById)}
                    />
                  ))
                )}
              </div>
            </AccordionPanel>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
};
