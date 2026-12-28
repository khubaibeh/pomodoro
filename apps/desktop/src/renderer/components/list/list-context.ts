import { createContext } from "svelte";
import type { ListVariant } from "./list.styles.ts";

type ReadVariant = () => ListVariant;

const [getVariant, setVariant, hasVariant] = createContext<ReadVariant>();

export const provideListVariant = (read: ReadVariant): ReadVariant => setVariant(read);

export const readListVariant = (): ReadVariant => (hasVariant() ? getVariant() : () => "plain");
