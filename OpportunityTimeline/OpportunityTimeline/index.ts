import { IInputs, IOutputs } from "./generated/ManifestTypes";
import * as React from "react";
import { FluentProvider } from "@fluentui/react-components";
import { TimelineApp } from "./components/TimelineApp";
import { highparTheme } from "./theme";

const EMPTY_GUID = "00000000-0000-0000-0000-000000000000";

function getRecordId(context: ComponentFramework.Context<IInputs>): string | null {
  // Model-driven field control: the current record is the Opportunity.
  // entityId is exposed via mode.contextInfo (newer) or page (fallback).
  const anyCtx = context as unknown as {
    mode?: { contextInfo?: { entityId?: string } };
    page?: { entityId?: string };
  };
  const raw = anyCtx.mode?.contextInfo?.entityId ?? anyCtx.page?.entityId ?? "";
  const id = raw.replace(/[{}]/g, "");
  return id && id !== EMPTY_GUID ? id : null;
}

export class OpportunityTimeline
  implements ComponentFramework.ReactControl<IInputs, IOutputs>
{
  public init(
    _context: ComponentFramework.Context<IInputs>,
    _notifyOutputChanged: () => void,
    _state: ComponentFramework.Dictionary
  ): void {
    // No initialization needed; data is loaded by the React tree.
  }

  public updateView(
    context: ComponentFramework.Context<IInputs>
  ): React.ReactElement {
    // FluentProvider supplies the v9 theme tokens. Without it the tree (and
    // especially the Dialog, which portals to document.body) renders unthemed
    // — transparent surface, no background. applyStylesToPortals (default true)
    // themes the portaled Dialog too. The control fills the available height
    // so it isn't squeezed into the default field cell.
    return React.createElement(
      FluentProvider,
      {
        theme: highparTheme,
        style: { height: "100%", width: "100%", minHeight: 600 },
      },
      React.createElement(TimelineApp, {
        webAPI: context.webAPI,
        opportunityId: getRecordId(context),
        currentStageName: context.parameters.currentStage?.raw ?? null,
      })
    );
  }

  public getOutputs(): IOutputs {
    return {};
  }

  public destroy(): void {
    // Nothing to clean up.
  }
}
