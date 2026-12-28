import { createContext } from "svelte";

type ReadErrorId = () => string | undefined;

const [getErrorId, setErrorId, hasErrorId] = createContext<ReadErrorId>();

export const provideRowErrorId = (read: ReadErrorId): ReadErrorId => setErrorId(read);

export const readRowErrorId = (): ReadErrorId => (hasErrorId() ? getErrorId() : () => undefined);
