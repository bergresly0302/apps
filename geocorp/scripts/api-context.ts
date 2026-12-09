export const API_PERMISSION_CONTEXT = Symbol.for('geocorp.api-permissions')
export const API_ACTOR_CONTEXT = Symbol.for('geocorp.api-actor')
export type ApiActor = { id: string; name: string; email: string; roleId: string }
export type ApiPermissionRequest = { [API_PERMISSION_CONTEXT]?: Set<string>; [API_ACTOR_CONTEXT]?: ApiActor }
