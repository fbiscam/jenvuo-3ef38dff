import { createContext, useContext, type Dispatch, type SetStateAction } from "react";
export type RevivalChatState = { activeId: string | null; setActiveId: Dispatch<SetStateAction<string | null>>; selectedModel: string; setSelectedModel: Dispatch<SetStateAction<string>>; temporary: boolean; epoch: number; uploads: File[]; setUploads: Dispatch<SetStateAction<File[]>>; newChat: (temporary?: boolean) => void };
export const RevivalChatContext = createContext<RevivalChatState>({ activeId: null, setActiveId: () => {}, selectedModel: "", setSelectedModel: () => {}, temporary: false, epoch: 0, uploads: [], setUploads: () => {}, newChat: () => {} });
export const useRevivalChat = () => useContext(RevivalChatContext);
