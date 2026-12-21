import { createContext, useContext, type Dispatch, type SetStateAction } from "react";
export type RevivalChatState = { temporary: boolean; epoch: number; uploads: File[]; setUploads: Dispatch<SetStateAction<File[]>>; newChat: (temporary?: boolean) => void };
export const RevivalChatContext = createContext<RevivalChatState>({ temporary: false, epoch: 0, uploads: [], setUploads: () => {}, newChat: () => {} });
export const useRevivalChat = () => useContext(RevivalChatContext);
