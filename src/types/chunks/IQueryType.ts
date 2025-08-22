export enum QueryType {
  SELECT = "SELECT",
  INSERT = "INSERT",
  UPDATE = "UPDATE",
  DELETE = "DELETE",
  CREATE = "CREATE",

  // used when immediate reads happen after write
  FORCED_WRITE = "FORCED_WRITE",
}

export type IMaterializedViewsTypes = {
  erc20MaterializedViews: string[];
  erc721MaterializedViews: string[];
};
