/** Temporary conversations must never overwrite or restore the ordinary saved chat. */
export function canPersistConversation(temporary: boolean, restored: boolean, userId: string | undefined) { return !temporary && restored && !!userId; }
export function canRestoreConversation(temporary: boolean, epoch: number) { return !temporary && epoch === 0; }
