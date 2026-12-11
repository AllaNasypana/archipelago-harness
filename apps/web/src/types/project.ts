/** What the create answer carries to the browser: the new Project's id and stored name. */
export type CreatedProject = { id: string; name: string };

/** A Project a list filter can pick, archived ones included. */
export type ProjectFilterOption = { id: string; name: string; archived: boolean };
