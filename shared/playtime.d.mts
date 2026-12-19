export type PlaytimeState={minutes:number;startedAt:number;remaining:number;breakStartedAt:number;breakRemaining:number}
export const playtimeChoices:readonly number[]
export const BREAK_SECONDS:number
export const IDLE_PAUSE_SECONDS:number
export function normalizePlaytime(value:unknown,now?:number):PlaytimeState
export function beginPlaytime(state:PlaytimeState,now?:number):PlaytimeState
export function tickPlaytime(state:PlaytimeState,seconds:number,now?:number):PlaytimeState
export function refundPlaytime(state:PlaytimeState,seconds:number):PlaytimeState
export function settlePlaytime(state:PlaytimeState,options?:{seconds?:number;refund?:number;now?:number}):PlaytimeState
export function formatPlaytime(seconds:number):string
