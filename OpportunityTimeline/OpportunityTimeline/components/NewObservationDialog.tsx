import * as React from "react";
import {
  Dialog,
  DialogSurface,
  DialogBody,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Textarea,
  Spinner,
  Text,
} from "@fluentui/react-components";

interface Props {
  open: boolean;
  saving: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
  onSave: (text: string) => void;
}

export const NewObservationDialog: React.FC<Props> = ({
  open,
  saving,
  error,
  onOpenChange,
  onSave,
}) => {
  const [text, setText] = React.useState("");

  React.useEffect(() => {
    if (open) setText("");
  }, [open]);

  const canSave = text.trim().length > 0 && !saving;

  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => !saving && onOpenChange(data.open)}
    >
      <DialogSurface>
        <DialogBody>
          <DialogTitle>Nova observação</DialogTitle>
          <DialogContent>
            <Textarea
              value={text}
              onChange={(_, data) => setText(data.value)}
              placeholder="Escreva a observação. Ela será registrada na fase atual e não poderá ser editada."
              resize="vertical"
              rows={5}
              disabled={saving}
              style={{ width: "100%" }}
            />
            {error && (
              <Text size={200} style={{ color: "var(--colorPaletteRedForeground1)" }}>
                {error}
              </Text>
            )}
          </DialogContent>
          <DialogActions>
            <Button
              appearance="secondary"
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              appearance="primary"
              disabled={!canSave}
              icon={saving ? <Spinner size="tiny" /> : undefined}
              onClick={() => onSave(text)}
            >
              Salvar
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
};
