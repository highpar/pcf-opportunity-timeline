import * as React from "react";
import {
  Button,
  Spinner,
  Text,
  makeStyles,
  tokens,
} from "@fluentui/react-components";
import { TimelineEvent, BpfStage } from "../types";
import {
  fetchObservations,
  fetchBpfStages,
  deriveStagesFromEvents,
  createManualObservation,
  fetchUserPhotos,
  fetchCurrentStageName,
} from "../services/timelineService";
import { PhaseAccordion } from "./PhaseAccordion";
import { NewObservationDialog } from "./NewObservationDialog";

const useStyles = makeStyles({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
    height: "100%",
    boxSizing: "border-box",
    padding: tokens.spacingVerticalM,
  },
  toolbar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: tokens.spacingHorizontalM,
  },
  center: { padding: tokens.spacingVerticalXXL, textAlign: "center" },
  bannerInfo: {
    backgroundColor: tokens.colorNeutralBackground3,
    color: tokens.colorNeutralForeground1,
    padding: tokens.spacingVerticalM,
    borderRadius: tokens.borderRadiusMedium,
  },
  bannerError: {
    backgroundColor: tokens.colorPaletteRedBackground2,
    color: tokens.colorPaletteRedForeground1,
    padding: tokens.spacingVerticalM,
    borderRadius: tokens.borderRadiusMedium,
  },
});

interface Props {
  webAPI: ComponentFramework.WebApi;
  opportunityId: string | null;
  currentStageName: string | null;
}

export const TimelineApp: React.FC<Props> = ({
  webAPI,
  opportunityId,
  currentStageName,
}) => {
  const styles = useStyles();
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [events, setEvents] = React.useState<TimelineEvent[]>([]);
  const [stages, setStages] = React.useState<BpfStage[]>([]);
  const [photos, setPhotos] = React.useState<Map<string, string>>(new Map());
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!opportunityId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [evts, envStages] = await Promise.all([
        fetchObservations(webAPI, opportunityId),
        fetchBpfStages(webAPI),
      ]);
      setEvents(evts);
      setStages(envStages.length > 0 ? envStages : deriveStagesFromEvents(evts));
      setPhotos(await fetchUserPhotos(webAPI, evts.map((e) => e.createdById)));
    } catch (e) {
      setError("Não foi possível carregar a linha do tempo.");
      console.error("OpportunityTimeline load error", e);
    } finally {
      setLoading(false);
    }
  }, [webAPI, opportunityId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async (text: string) => {
    if (!opportunityId) return;
    setSaving(true);
    setSaveError(null);
    try {
      // Resolve the live BPF stage (the bound field lags behind the flow);
      // fall back to the bound value only if the live read is unavailable.
      const liveStage = await fetchCurrentStageName(webAPI, opportunityId);
      await createManualObservation(
        webAPI,
        opportunityId,
        text,
        liveStage ?? currentStageName
      );
      setDialogOpen(false);
      await load();
    } catch (e) {
      setSaveError("Falha ao salvar a observação. Tente novamente.");
      console.error("OpportunityTimeline save error", e);
    } finally {
      setSaving(false);
    }
  };

  if (!opportunityId) {
    return (
      <div className={styles.bannerInfo}>
        <Text size={300}>
          Salve a oportunidade para registrar e visualizar observações.
        </Text>
      </div>
    );
  }

  return (
    <div className={styles.root}>
      <div className={styles.toolbar}>
        <Button
          appearance="primary"
          onClick={() => setDialogOpen(true)}
          disabled={loading}
        >
          + Nova observação
        </Button>
      </div>

      {loading ? (
        <div className={styles.center}>
          <Spinner label="Carregando linha do tempo..." />
        </div>
      ) : error ? (
        <div className={styles.bannerError}>
          <Text size={300}>{error}</Text>
        </div>
      ) : (
        <PhaseAccordion
          stages={stages}
          events={events}
          photos={photos}
          currentStageName={currentStageName}
        />
      )}

      <NewObservationDialog
        open={dialogOpen}
        saving={saving}
        error={saveError}
        onOpenChange={setDialogOpen}
        onSave={(text) => void handleSave(text)}
      />
    </div>
  );
};
