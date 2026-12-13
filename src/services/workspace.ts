export type FieldType = "TEXT" | "STATUS" | "DATE";
export type WorkspaceColumn = { id: string; name: string; type: FieldType };
export type WorkspaceBoard = { id: string; revision: number; columns: WorkspaceColumn[] };
export type WorkspaceCell = { recordId: string; columnId: string; value: string };
export type WorkspaceSettings = { status: string; query: string; hidden: string[]; upcoming: boolean };
export type WorkspaceView = { id: string; name: string; shared: boolean; settings: WorkspaceSettings };
export type WorkspaceRecord = { id: string; startDate: string; endDate: string; status: string; crew: string[] };
export type BookingWorkspace = {
  board: WorkspaceBoard;
  rows: WorkspaceRecord[];
  cells: WorkspaceCell[];
  views: WorkspaceView[];
};

export const workspaceStatuses = ["To do", "In progress", "Ready"] as const;
export const defaultWorkspaceSettings: WorkspaceSettings = { status: "", query: "", hidden: [], upcoming: false };
