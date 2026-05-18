// Dataverse schema constants for the Opportunity Observation timeline.
// Logical names are lowercase; @odata.bind uses the lookup schema name.

export const OBSERVATION_ENTITY = "hlbs_opportunityobservation";
export const OPPORTUNITY_SET = "opportunities";
export const OPPORTUNITY_BIND_NAV = "hlbs_Opportunity"; // single-valued nav property for the lookup

export const F = {
  id: "hlbs_opportunityobservationid",
  name: "hlbs_name",
  text: "hlbs_observationtext",
  eventType: "hlbs_eventtype",
  stageName: "hlbs_stagename",
  previousStageName: "hlbs_previousstagename",
  opportunityValue: "_hlbs_opportunity_value",
  createdOn: "createdon",
  createdByValue: "_createdby_value",
} as const;

const FORMATTED = "@OData.Community.Display.V1.FormattedValue";
export const CREATED_BY_NAME_ANNOTATION = `${F.createdByValue}${FORMATTED}`;

export enum EventType {
  ManualObservation = 1,
  StageTransition = 2,
}

export interface TimelineEvent {
  id: string;
  name: string;
  text: string | null;
  eventType: EventType;
  stageName: string | null;
  previousStageName: string | null;
  createdOn: Date;
  createdById: string;
  createdByName: string;
}

export interface BpfStage {
  name: string;
  order: number;
}
