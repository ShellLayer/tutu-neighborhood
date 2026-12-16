export type PlaytimeState={minutes:number;startedAt:number;remaining:number;breakStartedAt:number;breakRemaining:number}
export const playtimeChoices:readonly number[]
export function normalizePlaytime(value:unknown,now?:number):PlaytimeState
export function beginPlaytime(state:PlaytimeState,now?:number):PlaytimeState
export function tickPlaytime(state:PlaytimeState,seconds:number,now?:number):PlaytimeState
export function formatPlaytime(seconds:number):string
